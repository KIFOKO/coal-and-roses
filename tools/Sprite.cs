using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class SpriteTool {
  static int[] Read(Bitmap b) {
    var r = new Rectangle(0, 0, b.Width, b.Height);
    var d = b.LockBits(r, ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
    var a = new int[b.Width * b.Height];
    Marshal.Copy(d.Scan0, a, 0, a.Length);
    b.UnlockBits(d);
    return a;
  }
  static Bitmap Write(int[] a, int w, int h) {
    var b = new Bitmap(w, h, PixelFormat.Format32bppArgb);
    var d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
    Marshal.Copy(a, 0, d.Scan0, a.Length);
    b.UnlockBits(d);
    return b;
  }
  static int Lum(int p) { int r = (p >> 16) & 255, g = (p >> 8) & 255, bl = p & 255; return Math.Max(r, Math.Max(g, bl)); }

  // Bounding box of opaque pixels inside a region.
  public static string Bounds(string path, int x0, int y0, int w, int h) {
    using (var b = new Bitmap(path)) {
      var a = Read(b);
      int minX = int.MaxValue, minY = int.MaxValue, maxX = -1, maxY = -1;
      for (int y = y0; y < y0 + h && y < b.Height; y++)
        for (int x = x0; x < x0 + w && x < b.Width; x++)
          if (((a[y * b.Width + x] >> 24) & 255) > 40) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
      return (minX - x0) + "," + (minY - y0) + "," + (maxX - x0) + "," + (maxY - y0);
    }
  }

  // Flood-fill the dark background from the image border and make it transparent.
  public static void KeyOut(string src, string dst, int threshold) {
    using (var b0 = new Bitmap(src))
    using (var b = new Bitmap(b0.Width, b0.Height, PixelFormat.Format32bppArgb)) {
      using (var g = Graphics.FromImage(b)) g.DrawImage(b0, 0, 0, b0.Width, b0.Height);
      int w = b.Width, h = b.Height;
      var a = Read(b);
      var bg = new bool[w * h];
      var q = new Queue<int>();
      Action<int> push = i => { if (!bg[i] && Lum(a[i]) < threshold) { bg[i] = true; q.Enqueue(i); } };
      for (int x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
      for (int y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
      while (q.Count > 0) {
        int i = q.Dequeue(), x = i % w, y = i / w;
        if (x > 0) push(i - 1); if (x < w - 1) push(i + 1);
        if (y > 0) push(i - w); if (y < h - 1) push(i + w);
      }
      for (int i = 0; i < a.Length; i++) if (bg[i]) a[i] = 0;
      using (var o = Write(a, w, h)) o.Save(dst, ImageFormat.Png);
    }
  }

  // Polygons: "x,y x,y x,y;x,y ..." in source pixels.
  static List<PointF[]> Polys(string s) {
    var list = new List<PointF[]>();
    if (string.IsNullOrWhiteSpace(s)) return list;
    foreach (var poly in s.Split(';')) {
      var pts = new List<PointF>();
      foreach (var p in poly.Trim().Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries)) {
        var xy = p.Split(',');
        pts.Add(new PointF(float.Parse(xy[0], System.Globalization.CultureInfo.InvariantCulture), float.Parse(xy[1], System.Globalization.CultureInfo.InvariantCulture)));
      }
      if (pts.Count > 2) list.Add(pts.ToArray());
    }
    return list;
  }
  static bool Inside(PointF[] poly, float x, float y) {
    bool c = false;
    for (int i = 0, j = poly.Length - 1; i < poly.Length; j = i++)
      if (((poly[i].Y > y) != (poly[j].Y > y)) &&
          (x < (poly[j].X - poly[i].X) * (y - poly[i].Y) / (poly[j].Y - poly[i].Y) + poly[i].X)) c = !c;
    return c;
  }

  // Remove the paved base under a building.
  // keep: never touched. force: always removed. Elsewhere, if satMax < 1, only light grey
  // (concrete-like) pixels go; with satMax >= 1 everything outside `keep` goes.
  // Leftover specks smaller than minComp pixels are cleared.
  public static void RemoveBase(string src, string dst, string keep, string force, double satMax, int lumMin, int minComp) {
    using (var b = new Bitmap(src)) {
      int w = b.Width, h = b.Height;
      var a = Read(b);
      var K = Polys(keep); var F = Polys(force);
      for (int y = 0; y < h; y++)
        for (int x = 0; x < w; x++) {
          int i = y * w + x, p = a[i];
          if (((p >> 24) & 255) == 0) continue;
          float fx = x + 0.5f, fy = y + 0.5f;
          bool k = false; foreach (var poly in K) if (Inside(poly, fx, fy)) { k = true; break; }
          if (k) continue;
          bool f = false; foreach (var poly in F) if (Inside(poly, fx, fy)) { f = true; break; }
          bool remove = f || satMax >= 1;
          if (!remove) {
            int r = (p >> 16) & 255, g = (p >> 8) & 255, bl = p & 255;
            int mx = Math.Max(r, Math.Max(g, bl)), mn = Math.Min(r, Math.Min(g, bl));
            double sat = mx == 0 ? 0 : (mx - mn) / (double)mx;
            remove = mx >= lumMin && sat <= satMax;
          }
          if (remove) a[i] = 0;
        }
      // Drop small islands left on the former base.
      var seen = new bool[w * h];
      var stack = new Stack<int>(); var comp = new List<int>();
      for (int s = 0; s < a.Length; s++) {
        if (seen[s] || ((a[s] >> 24) & 255) == 0) continue;
        comp.Clear(); stack.Push(s); seen[s] = true;
        while (stack.Count > 0) {
          int i = stack.Pop(); comp.Add(i); int x = i % w, y = i / w;
          for (int d = 0; d < 4; d++) {
            int nx = x + (d == 0 ? 1 : d == 1 ? -1 : 0), ny = y + (d == 2 ? 1 : d == 3 ? -1 : 0);
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            int n = ny * w + nx;
            if (!seen[n] && ((a[n] >> 24) & 255) != 0) { seen[n] = true; stack.Push(n); }
          }
        }
        if (comp.Count < minComp) foreach (int i in comp) a[i] = 0;
      }
      using (var o = Write(a, w, h)) o.Save(dst, ImageFormat.Png);
    }
  }

  // Make the sheet `rows` cells tall, keeping existing cells; new cells are empty.
  public static void SetRows(string sheetPath, int rows, string outPath) {
    using (var src = new Bitmap(sheetPath)) {
      int h = (int)Math.Round(src.Width / 4.0 * rows);
      using (var dst = new Bitmap(src.Width, h, PixelFormat.Format32bppArgb)) {
        using (var g = Graphics.FromImage(dst)) {
          g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceCopy;
          g.DrawImage(src, new Rectangle(0, 0, src.Width, Math.Min(h, src.Height)), 0, 0, src.Width, Math.Min(h, src.Height), GraphicsUnit.Pixel);
        }
        dst.Save(outPath, ImageFormat.Png);
      }
    }
  }

  // Put an RGBA image into cell `id` of a 4x4 sheet: crop to content, fit, bottom-align.
  public static void Place(string sheetPath, string spritePath, int id, double fill, double bottomPad, string outPath) {
    Place(sheetPath, spritePath, id, fill, bottomPad, outPath, spritePath);
  }
  // boundsPath: image whose content box sets scale and position (e.g. the version with its base),
  // so a building keeps the same size and spot on the tile after its base is removed.
  public static void Place(string sheetPath, string spritePath, int id, double fill, double bottomPad, string outPath, string boundsPath) {
    using (var sheet0 = new Bitmap(sheetPath))
    using (var sheet = new Bitmap(sheet0.Width, sheet0.Height, PixelFormat.Format32bppArgb))
    using (var sp = new Bitmap(spritePath)) {
      using (var g = Graphics.FromImage(sheet)) g.DrawImage(sheet0, 0, 0, sheet0.Width, sheet0.Height);
      var bb = Bounds(boundsPath, 0, 0, sp.Width, sp.Height).Split(',');
      int bx = int.Parse(bb[0]), by = int.Parse(bb[1]), bw = int.Parse(bb[2]) - bx + 1, bh = int.Parse(bb[3]) - by + 1;
      double s = sheet.Width / 4.0;
      int cx0 = (int)Math.Round((id % 4) * s), cy0 = (int)Math.Round((id / 4) * s);
      int cs = (int)Math.Round(((id % 4) + 1) * s) - cx0;
      double box = (s - 6) * fill;
      double k = Math.Min(box / bw, box / bh);
      int dw = (int)Math.Round(bw * k), dh = (int)Math.Round(bh * k);
      int dx = cx0 + (cs - dw) / 2;
      int dy = cy0 + cs - 3 - (int)Math.Round(bottomPad * s) - dh;
      // Clear cell.
      var data = sheet.LockBits(new Rectangle(0, 0, sheet.Width, sheet.Height), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
      var arr = new int[sheet.Width * sheet.Height];
      Marshal.Copy(data.Scan0, arr, 0, arr.Length);
      for (int y = cy0; y < Math.Min(sheet.Height, cy0 + cs); y++)
        for (int x = cx0; x < Math.Min(sheet.Width, cx0 + cs); x++) arr[y * sheet.Width + x] = 0;
      Marshal.Copy(arr, 0, data.Scan0, arr.Length);
      sheet.UnlockBits(data);
      using (var g = Graphics.FromImage(sheet)) {
        g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
        g.CompositingMode = System.Drawing.Drawing2D.CompositingMode.SourceOver;
        var ia = new ImageAttributes();
        ia.SetWrapMode(System.Drawing.Drawing2D.WrapMode.TileFlipXY);
        g.DrawImage(sp, new Rectangle(dx, dy, dw, dh), bx, by, bw, bh, GraphicsUnit.Pixel, ia);
      }
      sheet.Save(outPath, ImageFormat.Png);
    }
  }
}

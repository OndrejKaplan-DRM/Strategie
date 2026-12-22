// Kostra: zápis matic kostí přímo do textury, ze které je čte shader.

/** Zápis kostí: násobení 3×4 matic (po řádcích) od rodiče k dítěti. */
export class Pose {
  constructor(data) {
    this.d = data;
    this.o = 0;
    this.r = new Float32Array(12);
  }
  root(x, y, z, yaw, pitch = 0, roll = 0, s = 1) {
    const r = this.r,
      cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cx = Math.cos(pitch),
      sx = Math.sin(pitch),
      cz = Math.cos(roll),
      sz = Math.sin(roll);
    r[0] = (cy * cz + sy * sx * sz) * s;
    r[1] = (-cy * sz + sy * sx * cz) * s;
    r[2] = sy * cx * s;
    r[3] = x;
    r[4] = cx * sz * s;
    r[5] = cx * cz * s;
    r[6] = -sx * s;
    r[7] = y;
    r[8] = (-sy * cz + cy * sx * sz) * s;
    r[9] = (sy * sz + cy * sx * cz) * s;
    r[10] = cy * cx * s;
    r[11] = z;
  }
  /** Kost i s rodičem p (-1 = kořen): posun, otočení YXZ, měřítko. */
  b(i, p, tx, ty, tz, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const d = this.d,
      o = this.o + i * 12,
      A = p < 0 ? this.r : d,
      q = p < 0 ? 0 : this.o + p * 12;
    const a0 = A[q],
      a1 = A[q + 1],
      a2 = A[q + 2],
      a3 = A[q + 3],
      a4 = A[q + 4],
      a5 = A[q + 5],
      a6 = A[q + 6],
      a7 = A[q + 7],
      a8 = A[q + 8],
      a9 = A[q + 9],
      a10 = A[q + 10],
      a11 = A[q + 11];
    let m0 = 1,
      m1 = 0,
      m2 = 0,
      m3 = 0,
      m4 = 1,
      m5 = 0,
      m6 = 0,
      m7 = 0,
      m8 = 1;
    if (rx || ry || rz) {
      const cx = Math.cos(rx),
        s1 = Math.sin(rx),
        cy = Math.cos(ry),
        s2 = Math.sin(ry),
        cz = Math.cos(rz),
        s3 = Math.sin(rz);
      m0 = cy * cz + s2 * s1 * s3;
      m1 = -cy * s3 + s2 * s1 * cz;
      m2 = s2 * cx;
      m3 = cx * s3;
      m4 = cx * cz;
      m5 = -s1;
      m6 = -s2 * cz + cy * s1 * s3;
      m7 = s2 * s3 + cy * s1 * cz;
      m8 = cy * cx;
    }
    m0 *= sx;
    m3 *= sx;
    m6 *= sx;
    m1 *= sy;
    m4 *= sy;
    m7 *= sy;
    m2 *= sz;
    m5 *= sz;
    m8 *= sz;
    d[o] = a0 * m0 + a1 * m3 + a2 * m6;
    d[o + 1] = a0 * m1 + a1 * m4 + a2 * m7;
    d[o + 2] = a0 * m2 + a1 * m5 + a2 * m8;
    d[o + 3] = a0 * tx + a1 * ty + a2 * tz + a3;
    d[o + 4] = a4 * m0 + a5 * m3 + a6 * m6;
    d[o + 5] = a4 * m1 + a5 * m4 + a6 * m7;
    d[o + 6] = a4 * m2 + a5 * m5 + a6 * m8;
    d[o + 7] = a4 * tx + a5 * ty + a6 * tz + a7;
    d[o + 8] = a8 * m0 + a9 * m3 + a10 * m6;
    d[o + 9] = a8 * m1 + a9 * m4 + a10 * m7;
    d[o + 10] = a8 * m2 + a9 * m5 + a10 * m8;
    d[o + 11] = a8 * tx + a9 * ty + a10 * tz + a11;
  }
  /** Kloub z klidové polohy modelu: otočení, měřítko, posun navíc. */
  j(i, rx = 0, ry = 0, rz = 0, s = 1, dx = 0, dy = 0, dz = 0, sy = s, sz = s) {
    const r = this.rest[i],
      o = r.o;
    this.b(i, r.p, o[0] + dx, o[1] + dy, o[2] + dz, rx, ry, rz, s, sy, sz);
  }
  /** Kloub otočený o úhel an kolem osy (ax, ay, az), předtím celý kolem svislice o ry. */
  osa(i, ax, ay, az, an, ry = 0) {
    const R = this.rest[i],
      o = R.o,
      d = this.d,
      k = this.o + i * 12,
      A = R.p < 0 ? this.r : d,
      q = R.p < 0 ? 0 : this.o + R.p * 12,
      c = Math.cos(an),
      s = Math.sin(an),
      t = 1 - c,
      cy = Math.cos(ry),
      sy = Math.sin(ry);
    const n0 = t * ax * ax + c,
      n1 = t * ax * ay - s * az,
      n2 = t * ax * az + s * ay,
      n3 = t * ax * ay + s * az,
      n4 = t * ay * ay + c,
      n5 = t * ay * az - s * ax,
      n6 = t * ax * az - s * ay,
      n7 = t * ay * az + s * ax,
      n8 = t * az * az + c;
    const m0 = cy * n0 + sy * n6,
      m1 = cy * n1 + sy * n7,
      m2 = cy * n2 + sy * n8,
      m6 = cy * n6 - sy * n0,
      m7 = cy * n7 - sy * n1,
      m8 = cy * n8 - sy * n2;
    for (let r = 0; r < 3; r++) {
      const a = A[q + r * 4],
        b = A[q + r * 4 + 1],
        e = A[q + r * 4 + 2],
        f = A[q + r * 4 + 3],
        z = k + r * 4;
      d[z] = a * m0 + b * n3 + e * m6;
      d[z + 1] = a * m1 + b * n4 + e * m7;
      d[z + 2] = a * m2 + b * n5 + e * m8;
      d[z + 3] = a * o[0] + b * o[1] + e * o[2] + f;
    }
  }
  /** Poloha kosti ve světě (pro ústí hlavní apod.). */
  at(i, x, y, z, out) {
    const d = this.d,
      o = this.o + i * 12;
    out.x = d[o] * x + d[o + 1] * y + d[o + 2] * z + d[o + 3];
    out.y = d[o + 4] * x + d[o + 5] * y + d[o + 6] * z + d[o + 7];
    out.z = d[o + 8] * x + d[o + 9] * y + d[o + 10] * z + d[o + 11];
    return out;
  }
}

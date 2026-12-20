import * as FT from "./three-DERiniFr-6060213467b2c3.js";
const e={Box3:FT.kt,BoxGeometry:FT.jt,BufferAttribute:FT.Mt,BufferGeometry:FT.Nt,Color:FT.Lt,ConeGeometry:FT.Rt,CylinderGeometry:FT.Bt,Euler:FT.Gt,Float32BufferAttribute:FT.qt,IcosahedronGeometry:FT.tn,InstancedBufferAttribute:FT.nn,InstancedMesh:FT.in,LatheGeometry:FT.on,Matrix3:FT.hn,Matrix4:FT.gn,Quaternion:FT.kn,Sphere:FT.Un,SphereGeometry:FT.Wn,Vector2:FT.er,Vector3:FT.tr}
const t=e.BufferAttribute,n=e.BufferGeometry,r=FT.Ft,i=e.Color,a=e.Vector3
// src/render/VegetationView.ts
var o = class {
	left = new a();
	right = new a();
	a = new a();
	b = new a();
	enabled = !1;
	changed(e, t = 0) {
		if (!e || e.view?.enabled || e.filmOffset) {
			let e = this.enabled;
			return this.enabled = !1, e;
		}
		let n = e.aspect * Math.tan(Math.max(e.getEffectiveFOV(), t) * Math.PI / 360);
		return this.a.set(1, 0, -n).normalize().applyQuaternion(e.quaternion), this.b.set(-1, 0, -n).normalize().applyQuaternion(e.quaternion), this.enabled && this.a.distanceToSquared(this.left) <= .0625 && this.b.distanceToSquared(this.right) <= .0625 ? !1 : (this.enabled = !0, this.left.copy(this.a), this.right.copy(this.b), !0);
	}
	outside(e, t, n, r) {
		if (!this.enabled) return !1;
		let i = this.left, a = this.right, o = -Math.min(i.x * e + i.y * t + i.z * n, a.x * e + a.y * t + a.z * n) - r - 5;
		return o > 0 && o * o > .0625 * (e * e + t * t + n * n);
	}
}, s = class extends e.InstancedMesh {
	mainCamera;
	prefix = 0;
	total = 0;
	onBeforeRender(e, t, n) {
		this.mainCamera && (this.count = n === this.mainCamera ? this.prefix : this.total);
	}
	onAfterRender() {
		this.mainCamera && (this.count = this.total);
	}
	occupied = new e.Box3();
	local = new e.Sphere();
	crowns;
	transformed = new e.Sphere();
	box = new e.Box3();
	intersectsFrustum(e) {
		if (!this.count) return !1;if(this.campCover)return campCoverVisible(this,e,this.transformed);
		if (this.local.isEmpty()) return super.intersectsFrustum(e);
		if (!e.intersectsSphere(this.transformed.copy(this.local).applyMatrix4(this.matrixWorld)) || !e.intersectsBox(this.box.copy(this.occupied).applyMatrix4(this.matrixWorld))) return !1;
		if (!this.crowns) return !0;
		for (let t = 0; t < this.count * 4; t += 4) if (this.transformed.center.fromArray(this.crowns, t), this.transformed.radius = this.crowns[t + 3], e.intersectsSphere(this.transformed.applyMatrix4(this.matrixWorld))) return !0;
		return !1;
	}
}, c = class {
	viewCulling;
	constructor(e = !1) {
		this.viewCulling = e;
	}
	view = new o();
	groups = [];
	fading = [];
	cover = [];
	grassMeshes = [];
	r = {
		near: 40,
		mid: 120,
		grassNear: 25,
		grassKeep: .4
	};
	point = new e.Vector3();
	pose = new e.Matrix4();
	crown = new e.Sphere();
	last = new e.Vector3(1e9, 0, 1e9);
	t = 0;
	projection = 1;
	compact = !1;
	horizon = 1e400;
	setProjection(e, t, n = 1e400) {
		let r = e.projectionMatrix.elements[5] * Math.sqrt(t / 900), i = Math.max(.75, Math.min(1.5, Math.round(r * .7 * 4) / 4)), a = this.compact ? Math.ceil(n * 1.08 / 16) * 16 + 4 : 1e400;
		if (i !== this.projection || a !== this.horizon) {
			this.horizon = a, this.projection = i, this.t = 0;
			for (let e of this.groups) e.stale = !0;
		}
	}
	written = 0;
	add(t, n, r, i, a) {
		let o = n.length / 16, c = new Float32Array(o * 2), l = new Float32Array(o), u = new e.Vector3(), d = new e.Box3(), f = new Float32Array(o), p = 1e400, m = 0, h = 1, g = 0;
		for (let e of t.geos) e.boundingSphere || e.computeBoundingSphere(), g = Math.max(g, e.boundingSphere.radius + e.boundingSphere.center.length());
		for (let e = 0; e < o; e++) {
			let r = n[e * 16 + 12], i = n[e * 16 + 13], a = n[e * 16 + 14];
			c[e * 2] = r, c[e * 2 + 1] = a, d.expandByPoint(u.set(r, i, a));
			for (let t = e * 16; t < e * 16 + 12; t += 4) h = Math.max(h, Math.hypot(n[t], n[t + 1], n[t + 2]));
			let o = Math.sin(r * 12.9898 + a * 78.233) * 43758.5453;
			l[e] = o - Math.floor(o);
			let s = t.geos.length === 5 ? Math.min(1.35, Math.max(.8, Math.sqrt(Math.abs(n[e * 16 + 5])))) : 1;
			f[e] = (t.stagger ? .93 + l[e] * .14 : 1) / s, p = Math.min(p, f[e]), m = Math.max(m, f[e]);
		}
		let _ = d.getBoundingSphere(new e.Sphere());
		_.radius += h * g + .6;
		let v = t.geos.map((n, r) => {
			let c = new s(n, i, o);
			return c.instanceColor = new e.InstancedBufferAttribute(new Float32Array(o * 3), 3), c.count = 0, c.castShadow = t.shadow[r], c.receiveShadow = a && r < 2, c.matrixAutoUpdate = !1, c.boundingSphere = _.clone(), c.userData.vegLevel = r, r >= 3 && t.geos.length === 5 && (c.crowns = new Float32Array(o * 4)), t.grass && this.grassMeshes.push(c), c;
		});
		return this.groups.push({
			levels: t,
			n: o,
			mats: n,
			cols: r,
			xz: c,
			keep: l,
			meshes: v,
			sphere: _,
			padding: h * g + .6,
			distanceFactor: f,
			minFactor: p,
			maxFactor: m,
			front: new Uint32Array(v.length),
			membership: new Int8Array(o).fill(-2),
			counts: new Uint32Array(v.length),
			uniform: -2,
			stale: !0
		}), t.fadeShadows && this.fading.push(this.groups[this.groups.length - 1]), v;
	}
	setRanges(e, t, n = 1) {
		let r = t ? .7 : 1, i = {
			near: e.near * r * n,
			mid: e.mid * r * n,
			grassNear: Math.min(60, e.grassNear * n) * r,
			grassKeep: Math.min(1, e.grassKeep * n) * (t ? .6 : 1),
			sparse: e.sparse
		}, a = t || !!e.sparse;
		if (a !== this.compact || i.near !== this.r.near || i.mid !== this.r.mid || i.grassNear !== this.r.grassNear || i.grassKeep !== this.r.grassKeep || i.sparse !== this.r.sparse) {
			this.compact = a, this.r = i, this.t = 0;
			for (let e of this.cover) e.invalidate();
			for (let e of this.groups) e.uniform = -2, e.stale = !0;
		}
	}
	band(e, t) {
		let n = e.levels.rangeScale ?? 1;
		if (e.meshes.length !== 5) return t < this.r.near * n ? 0 : t < this.r.mid * n ? 1 : 2;
		let r = t / (n * this.projection);
		return !this.compact && r < this.r.near * .55 ? 0 : r < this.r.near * 1.06 ? 1 : r < this.r.mid * .92 ? 2 : r < this.r.mid * 1.96 ? 3 : 4;
	}
	level(e, t, n, r) {
		let i = e.levels.stagger ? Math.sqrt((e.xz[t * 2] - n) ** 2 + (e.xz[t * 2 + 1] - r) ** 2 + (e.mats[t * 16 + 13] + 4 - this.last.y) ** 2) : Math.hypot(e.xz[t * 2] - n, e.xz[t * 2 + 1] - r);
		if (e.levels.grass) return i < this.r.grassNear ? 0 : e.keep[t] < this.r.grassKeep ? 1 : -1;
		if (e.meshes.length === 5 && i > this.horizon + e.padding + 4) return -1;
		let a = i * e.distanceFactor[t], o = this.band(e, a), s = e.levels.hysteresis, c = e.membership[t];
		return s && c >= 0 && o !== c && this.band(e, a + (o > c ? -s : s)) === c ? c : o;
	}
	update(e, t, n = !1, r, i = 0) {
		let a = this.view.changed(this.viewCulling ? r : void 0, i);
		this.sortBands(e, t, n, a, this.viewCulling ? r : void 0);
		for (let e of this.fading) !e.stale && (!this.viewCulling || e.counts[0] || e.counts[1]) && e.levels.fadeShadows(e, t, this.r.near * this.projection);
	}
	sortBands(e, t, n, r, i) {
		this.t -= e;
		let a = t.distanceToSquared(this.last) > 16;
		if (i && !r && !a && !n) for (let e of this.cover) e.prepare?.(t, this.last);
		if (!r && !n && !a && this.t > 0) return;
		this.t = .25, (a || n) && this.last.copy(t);
		let o = this.last.x, s = this.last.z;
		this.written = 0;
		for (let e of this.cover) this.written += e.update(this.last, this.r, a || n || r, this.view, !!i,this.campSubmission);
		for (let e of this.groups) {
			if (!e.meshes[0].visible && !n) {
				e.stale = !0;
				continue;
			}
			if (!r && !a && !e.stale && !n) continue;
			let t = !!i || r || !!e.hidden && e.stale, c = !i && !!e.hidden;
			c && (e.hidden = void 0, e.bounds = void 0, e.slots = void 0);
			let l = i && !e.hidden;
			l && (e.bounds = new Float32Array(e.n * 4), e.hidden = new Uint8Array(e.n), e.slots = new Uint32Array(e.n)), e.stale = !1;
			let u = e.levels.stagger ? this.last.distanceTo(e.sphere.center) : Math.hypot(e.sphere.center.x - o, e.sphere.center.z - s), d = Math.max(0, u - e.sphere.radius) * e.minFactor, f = (u + e.sphere.radius) * e.maxFactor, p = this.band(e, d), m = e.meshes.length === 5 && u - e.sphere.radius > this.horizon + 4, h = e.meshes.length !== 5 || u + e.sphere.radius < this.horizon, g = i && h && e.meshes.length === 5 && this.band(e, d - (e.levels.hysteresis ?? 0)) === 4, _ = m ? -3 : g ? 4 : e.levels.hysteresis ? -1 : h && !e.levels.grass && p === this.band(e, f) ? p : -1, v = e.meshes[2]?.geometry.userData.oakPortrait === !0;
			if (!v && _ !== -1 && e.uniform === _ && (!t || _ >= 3 || m)) continue;
			e.uniform = _;
			let y = l || c ? 7 : 0;
			if (v && (a || n)) for (let t = 2; t < e.meshes.length; t++) e.counts[t] && (y |= 1 << t);
			for (let n = 0; n < e.n; n++) {
				let r = e.membership[n], i = m ? -1 : _ >= 0 ? _ : this.level(e, n, o, s);
				if (t && e.hidden && i >= 0 && i < 3) {
					let t = e.bounds, a = 4 * n;
					(l || r !== i) && (v && i === 2 ? (t[a] = e.xz[2 * n], t[a + 1] = e.mats[n * 16 + 13], t[a + 2] = e.xz[2 * n + 1], t[a + 3] = e.padding) : (this.crown.copy(e.meshes[i].geometry.boundingSphere).applyMatrix4(this.pose.fromArray(e.mats, n * 16)), this.crown.center.toArray(t, a), t[a + 3] = this.crown.radius + .6));
					let c = Number(this.view.outside(t[a] - o, t[a + 1] - this.last.y, t[a + 2] - s, t[a + 3]));
					e.hidden[n] !== c && (y |= 1 << i), e.hidden[n] = c;
				}
				r !== i && (r >= 0 && (y |= 1 << r), i >= 0 && (y |= 1 << i), e.membership[n] = i);
			}
			if (!y) continue;
			let b = e.counts;
			for (let t = 0; t < e.meshes.length; t++) y & 1 << t && (c && t < 3 && (e.meshes[t].crowns = void 0), e.meshes[t].occupied.makeEmpty(), b[t] = 0, e.front[t] = 0);
			if (e.hidden) for (let t = 0; t < e.n; t++) {
				let n = e.membership[t];
				n >= 0 && n < 3 && y & 1 << n && !e.hidden[t] && b[n]++;
			}
			for (let t = 0; t < e.n; t++) {
				let n = e.membership[t];
				if (n < 0 || !(y & 1 << n)) continue;
				let r = e.meshes[n];
				this.point.fromArray(e.mats, t * 16 + 12);
				let i = e.hidden && n < 3;
				if (i && e.hidden[t] && !e.levels.shadow[n]) continue;
				let a = i && !e.hidden[t] ? e.front[n]++ : b[n]++;
				if (e.slots && (e.slots[t] = a), r.occupied.expandByPoint(this.point), i) {
					if (!r.crowns || r.crowns.length < 4 * (a + 1)) {
						let t = new Float32Array(Math.min(e.n * 4, Math.max(32, (r.crowns?.length ?? 0) * 2)));
						r.crowns && t.set(r.crowns), r.crowns = t;
					}
					for (let n = 0; n < 4; n++) r.crowns[4 * a + n] = e.bounds[4 * t + n];
				} else r.crowns && n >= 3 && (this.crown.copy(r.geometry.boundingSphere).applyMatrix4(this.pose.fromArray(e.mats, t * 16)), this.crown.center.toArray(r.crowns, a * 4), r.crowns[a * 4 + 3] = this.crown.radius + .6);
				let c = r.instanceMatrix.array, l = r.instanceColor.array;
				for (let n = 0; n < 16; n++) c[a * 16 + n] = e.mats[t * 16 + n];
				if (v && n >= 2) {
					let r = o - this.point.x, i = s - this.point.z, l = a * 16, u = Math.hypot(r, i) || 1, d = Math.hypot(c[l], c[l + 1], c[l + 2]);
					c[l] = d * i / u, c[l + 1] = 0, c[l + 2] = -d * r / u, c[l + 8] = r / u, c[l + 9] = 0, c[l + 10] = i / u, e.levels.oakView?.(t, n, a, c);
				}
				for (let n = 0; n < 3; n++) l[a * 3 + n] = e.cols[t * 3 + n];
			}
			e.meshes.forEach((t, n) => {
				if (y & 1 << n) {
					if (t.count = t.total = b[n], t.prefix = e.front[n], t.mainCamera = e.levels.shadow[n] && t.prefix < t.total && n < 3 ? i : void 0, b[n]) {
						t.occupied.getBoundingSphere(t.local), t.occupied.expandByScalar(e.padding), t.local.radius += e.padding, e.levels.oakView && n >= 2 && (t.geometry.attributes.oakTile.needsUpdate = !0);
						for (let r of [t.instanceMatrix, t.instanceColor]) r.clearUpdateRanges(), i && b[n] < e.n && r.addUpdateRange(0, b[n] * r.itemSize), r.needsUpdate = !0;
					}
					this.written += b[n];
				}
			});
		}
	}
}, l = Math.PI * 2, u = (e, t, n) => e < t ? t : e > n ? n : e;
function d(e, t, n = 0) {
	let r = Math.imul(e, 374761393) ^ Math.imul(t, 668265263) ^ Math.imul(n, 0x55fdc781);
	return r = Math.imul(r ^ r >>> 13, 0x4bf19f61), r ^= r >>> 16, (r >>> 0) / 4294967296;
}
// src/render/CoverField.ts
var f = 24, p = 9, m = (e, t) => e * 65536 + t;
function h(e) {
	for (let t = 0; t < e.length; t += p) {
		let n = e[t + 3], r = e[t + 5];
		e[t + 3] = Math.cos(r) * n, e[t + 4] *= n, e[t + 5] = Math.sin(r) * n;
	}
	return new Float32Array(e);
}
var g = class {
	sample;
	persistent;
	radii = [];
	meshes = [];
	detailScale = 1;
	slopes;
	conform(e) {
		this.slopes = /* @__PURE__ */ new Map();
		for (let t of this.cells.values()) {
			let n = new Float32Array(t.length / p * 2);
			for (let r = 0, i = 0; r < t.length; r += p) {
				let a = t[r], o = t[r + 2], s = t[r + 3], c = t[r + 5], l = e(a + .5, o) - e(a - .5, o), u = e(a, o + .5) - e(a, o - .5);
				n[i++] = l * s - u * c, n[i++] = l * c + u * s;
			}
			this.slopes.set(t, n);
		}
		this.invalidate();
	}
	cells = /* @__PURE__ */ new Map();
	live = /* @__PURE__ */ new Map();
	stale = !0;
	constructor(t, n, r, i, a, o, c = !1) {
		this.sample = o, this.persistent = c;
		let l = /* @__PURE__ */ new Map();
		for (let e = 0; e < i.length; e += p) {
			let t = m(Math.floor(i[e] / f), Math.floor(i[e + 2] / f)), n = l.get(t);
			n || l.set(t, n = []);
			for (let t = 0; t < p; t++) n.push(i[e + t]);
		}
		for (let [e, t] of l) this.cells.set(e, h(t));
		let u = o ? t === "flower" ? 2048 : 8192 : Math.min(4096, i.length / p);
		for (let i of n) {
			let n = new s(i, r, u);
			n.instanceColor = new e.InstancedBufferAttribute(new Float32Array(u * 3), 3), n.boundingSphere = new e.Sphere(new e.Vector3(), a * 1.5 + 60), n.matrixAutoUpdate = !1, n.receiveShadow = !0, n.castShadow = c && !this.meshes.length, n.count = 0, n.userData.veg = t, n.userData.vegLevel = this.meshes.length, i.boundingSphere || i.computeBoundingSphere();
			let o = i.boundingSphere;
			this.radii.push(o.center.length() + o.radius), this.meshes.push(n);
		}
	}
	fringe = [];
	reach = 0;
	invalidate() {
		this.stale = !0, this.fringe.length = 0;
	}
	prepare(e, t) {
		if (!this.sample || !this.fringe.length || !this.meshes[0].visible) return;
		let n = e.x - t.x, r = e.z - t.z, i = Math.hypot(n, r);
		if (i < .25) return;
		let a = t.x + n * 5 / i, o = t.z + r * 5 / i, s = this.reach * this.reach, c = -1;
		for (let e = 0; e < this.fringe.length; e += 2) {
			let t = Math.max(0, Math.abs(this.fringe[e] + f / 2 - a) - f / 2), n = Math.max(0, Math.abs(this.fringe[e + 1] + f / 2 - o) - f / 2);
			t * t + n * n < s && (s = t * t + n * n, c = e);
		}
		if (c < 0) return;
		let l = this.fringe[c], u = this.fringe[c + 1], d = [];
		this.sample(l, u, f, d), this.live.set(m(l / f, u / f), h(d)), this.fringe.splice(c, 2);
	}
	update(e, t, n, r, i = !1,camp=false) {
		if (!this.meshes[0].visible) return this.stale = !0, 0;
		if (!n && !this.stale) return 0;
		this.stale = !1;
		let a = t.sparse && !this.persistent, o = u(t.grassNear, 1, a ? 15 : this.sample ? 41 : 60), s = this.persistent ? u(t.mid * 1.28, 72, 220) : o * (a ? this.sample ? 1.72 : 2 : 2.75), c = this.persistent ? 1 : Math.min(1, t.grassKeep * 2.4, this.sample ? 1710 / (o * o) : 1);
		this.fringe.length = 0, this.reach = s;
		let l = i && this.sample ? 1 : 0, g = Math.floor((e.x - s) / f), _ = Math.floor((e.z - s) / f), v = Math.floor((e.x + s) / f), y = Math.floor((e.z + s) / f);
		for (let e of this.meshes) e.count = 0;
		let b = [0, 0], x = (n) => {
			let i = this.slopes?.get(n);
			for (let l = 0; l < n.length; l += p) {
				let u = n[l], f = n[l + 1], m = n[l + 2], h = (u - e.x) ** 2 + (m - e.z) ** 2 + (f - e.y) ** 2;
				if (h >= s * s) continue;
				let g = d(Math.floor(u * 41), Math.floor(m * 41), 53), _ = o * (.86 + g * .28), v = h < _ * _;
				if (g > c || !v && !this.persistent && (g >= t.grassKeep || this.sample && g * h > 900)) continue;
				let y = Number.isFinite(t.near) ? _ * this.detailScale : _, x = this.meshes[h < y * y && !a ? 0 : 1] ?? this.meshes[0], S = x.userData.vegLevel;
				if (b[S]++ >= x.instanceMatrix.count || !x.castShadow && r?.outside(u - e.x, f - e.y, m - e.z, this.radii[S] * Math.max(Math.abs(n[l + 3]) + Math.abs(n[l + 5]), Math.abs(n[l + 4])))) continue;
				let C = x.count++, w = C * 16, T = C * 3, E = n[l + 3], D = n[l + 5], O = Math.min(1, (1 - h / (s * s)) * 2.7), k = x.instanceMatrix.array, A = x.instanceColor.array;
				if (k[w] = E, k[w + 2] = -D, k[w + 5] = n[l + 4] * O, k[w + 8] = D, k[w + 10] = E, k[w + 12] = u, k[w + 13] = f, k[w + 14] = m, i) {
					let e = l / p * 2;
					k[w + 1] = i[e], k[w + 9] = i[e + 1];
				}
				A[T] = n[l + 6], A[T + 1] = n[l + 7], A[T + 2] = n[l + 8];
			}
		}, S = this.sample ? /* @__PURE__ */ new Map() : void 0;
		for (let t = g - l; t <= v + l; t++) for (let n = _ - l; n <= y + l; n++) {
			let r = Math.max(0, Math.abs((t + .5) * f - e.x) - f / 2), i = Math.max(0, Math.abs((n + .5) * f - e.z) - f / 2);
			if (r * r + i * i > s * s) {
				if (l && S && r * r + i * i <= (s + 12) ** 2) {
					let e = m(t, n), a = this.live.get(e);
					a ? S.set(e, a) : r * r + i * i <= (s + 5) ** 2 && this.fringe.push(t * f, n * f);
				}
				continue;
			}
			let a = m(t, n), o = this.cells.get(a);
			if (o && x(o), this.sample && S) {
				let e = this.live.get(a);
				if (!e) {
					let r = [];
					this.sample(t * f, n * f, f, r), e = h(r);
				}
				S.set(a, e), x(e);
			}
		}
		S && (this.live = S);
		let C = 0;
		for (let e of this.meshes) if (e.count) {
			e.campCover=camp;for (let t of [e.instanceMatrix, e.instanceColor]) if(camp)queueCampInstances(t,e.count);else t.clearUpdateRanges(), t.addUpdateRange(0, e.count * t.itemSize), t.needsUpdate = !0;
			C += e.count;
		}
		return C;
	}
}, _ = (typeof location > "u" ? null : new URLSearchParams(location.search).get("bark")) !== "legacy", v = [
	3354408,
	5787200,
	8022097,
	0xa99578
].map((e) => new i(e)), y = new i(6582073), b = (e) => Math.max(0, Math.min(1, e)), x = /* @__PURE__ */ new Set([
	"pine",
	"crownpine",
	"cedar",
	"larch",
	"snowpine",
	"fir",
	"cypress"
]), S = class {
	species;
	seed;
	ink = new i();
	wash = new i();
	variation;
	warmth;
	constructor(e, t) {
		this.species = e, this.seed = t, this.variation = Math.sin(t * 2.4), this.warmth = e === "maple" ? .015 : x.has(e) ? -.038 : e === "oak" ? -.016 : 0;
	}
	sample(e, t, n, r, i, a, o = !1) {
		let s = this.variation, c = this.warmth, l = i < .72 ? b((i - .33) / .39) : i < 1 ? 1 + (i - .72) / .28 : 2 + b((i - 1) / .76), u = Math.min(2, Math.floor(l)), d = this.ink.copy(v[u]).lerp(v[u + 1], l - u), f = 1 + .058 * Math.sin(2 * Math.PI * r * a + .42 * Math.sin(t * 1.8));
		if (d.multiply(this.wash.setRGB(.96 + c + .028 * s, 1, 1 - c - .029 * s)), d.multiplyScalar(f * (1 + .038 * s) * (.84 + .16 * b(i / .56))), this.species === "birch" && d.lerp(this.wash.setHex(0xcabda0).multiplyScalar(i), .8), o && d.lerp(y, .67), t < 2.5) {
			let r = b(.54 + .32 * Math.sin(3.8 * e + n * 2.1 + this.seed) + .17 * Math.cos(n * 5 - t * 1.2)), a = b(1 - Math.max(0, t - .16) / (1.24 + 1.1 * r)) * r * (.69 + .29 * b(1.28 - i));
			d.lerp(this.wash.copy(y).multiplyScalar(.43 + .57 * Math.min(1.28, i)), a);
		}
		return d;
	}
};
function C(e, t, n = 0) {
	if (!_) return e;
	let { position: r, color: i, uv: a } = e.attributes, o = t === "crownpine", s = new S(t, n), c = o ? .325 : t === "maple" ? .21 : t === "wisteria" ? .225 : .247;
	for (let e = 0; e < i.count; e++) {
		let n = a.getX(e), l = a.getY(e);
		if (o ? n > 1 || l < .5 : l > .25 || (t === "wisteria" ? n < 1 / 3 || n > 2 / 3 : n < .5)) continue;
		let u = s.sample(r.getX(e), r.getY(e), r.getZ(e), n, i.getX(e) / c, o ? 5 : 12);
		i.setXYZ(e, b(u.r * (o ? .95 : 1.32)), b(u.g * (o ? 1.15 : 2.32)), b(u.b * (o ? 1.17 : 2.56)));
	}
	return e;
}
var w = /* @__PURE__ */ new WeakMap(), T = /* @__PURE__ */ new WeakMap();
function E(e, t, n, r = 0, i = 0, a = 0, o = 1) {
	_ && t !== "cactus" && w.set(e, {
		paint: new S(t, n),
		faces: [],
		x: r,
		y: i,
		z: a,
		scale: o
	});
}
function D(e, t, n, r = !1) {
	e.col.length > t && w.get(e)?.faces.push(t, n, Number(r));
}
function O(e, t, n) {
	let { faces: r, paint: i, scale: a } = e;
	for (let o = 0; o < r.length; o += 3) for (let s = r[o]; s < r[o] + 9; s += 3) {
		let c = (t[s] - e.x) / a, l = (t[s + 1] - e.y) / a, u = (t[s + 2] - e.z) / a, d = i.sample(c, l, u, Math.atan2(u, c) / (2 * Math.PI), r[o + 1], 5, !!r[o + 2]);
		n[s] = d.r * (l < 0 ? .4 : 1), n[s + 1] = d.g * (l < 0 ? .44 : 1), n[s + 2] = d.b * (l < 0 ? .52 : 1);
	}
}
function k(e, t) {
	let n = w.get(e);
	n && (w.delete(e), t ? T.set(t, n) : O(n, e.pos, e.col));
}
function A(e) {
	let t = T.get(e);
	t && (T.delete(e), O(t, e.attributes.position.array, e.attributes.color.array));
}
// src/render/creatures/Sculpt.ts
var j = new e.Vector3(), M = new e.Vector3(), N = new e.Vector3(), P = new e.Vector3(), ee = new e.Vector3(), F = new e.Color(), te = new e.Vector3(), I = new e.Vector3();
function L(e, t, n, r, i, a = 1) {
	if (j.set(...t), M.set(...n), N.set(...r), te.subVectors(M, j), I.subVectors(N, j), P.crossVectors(te, I), P.lengthSq() < 1e-14) return;
	P.normalize(), ee.copy(j).add(M).add(N).multiplyScalar(1 / 3), F.set(typeof i == "number" ? i : i(ee, P));
	let o = F.r * a, s = F.g * a, c = F.b * a;
	for (let t of [
		j,
		M,
		N
	]) e.pos.push(t.x, t.y, t.z), e.nor.push(P.x, P.y, P.z), e.col.push(o, s, c);
}
// src/world/Botany.ts
function R(e, t, n, r, i, a = 1) {
	let o = e.col.length;
	L(e, t, n, r, i, a), _ && i !== 0xb7cdda && i !== 3364672 && i !== 4560495 && i !== 0xa76228 && i !== 0xc88737 && D(e, o, a, i === 9602103 || i === 7831603 || i === 6456374 || i === 6320180);
}
var z = (e, t, n, r = 0, i = 0) => [
	r + t * Math.cos(e),
	n,
	i + t * Math.sin(e)
];
function B(e, t) {
	for (let n = t; n < e.nor.length; n += 9) {
		let t = e.nor[n + 1];
		if (t > .42 || t < -.999999) continue;
		let r = .24 + .42 * t, i = Math.sqrt((1 - r * r) / (1 - t * t));
		for (let t = n; t < n + 9; t += 3) e.nor[t] *= i, e.nor[t + 1] = r, e.nor[t + 2] *= i;
	}
}
function ne(e, t, n, r, i, a, o, s = !1) {
	let c = s ? 12 : 8, u = [];
	for (let f of s ? [
		0,
		.08,
		.19,
		.34,
		.46,
		.58,
		.72,
		.86,
		1
	] : [
		0,
		.19,
		.58,
		1
	]) {
		let s = [], p = t[1] + (n[1] - t[1]) * f, m = Math.sin(f * l) * r * .54, h = t[0] * (1 - f) + n[0] * f + m * Math.cos(o), g = t[2] * (1 - f) + n[2] * f + m * Math.sin(o), _ = (r * (1 - f) + i * f) * (1 + .66 * (1 - f) ** 8);
		for (let e = 0; e < c; e++) {
			let t = e * l / c + o + .58 * f;
			s.push(z(t, _ * (e % 2 ? 1.1 : .9), p, h, g));
		}
		if (u.length) for (let t = 0; t < c; t++) {
			let n = (t + 1) % c, i = .73 + d(o, t) * .75;
			if (R(e, u[t], s[t], s[n], a, i * (f === .19 ? .71 : 1)), R(e, u[t], s[n], u[n], a, i * (t % 2 ? .68 : 1.28)), t % 2 == 0 || f <= .19) continue;
			let m = u[t], v = s[n], y = s[t], b = [
				.73 * y[0] + .27 * v[0],
				.73 * y[1] + .27 * v[1],
				.73 * y[2] + .27 * v[2]
			], x = z(t * l / c + o + .58 * f + .031, _ * 1.13, p, h, g);
			if (R(e, m, y, x, a, i * 1.44), R(e, m, x, b, a, i * .46), f !== .58 || r < .26 || t !== 1 + o % 4 * 2) continue;
			let S = o + (t + .19) * l / c + .31;
			for (let t = 0; t < 3; t++) {
				let n = .26 + t * .23, i = r * (t === 1 ? .7 : .44), a = m[0] + (x[0] - m[0]) * n, o = m[1] + (p - m[1]) * n, s = m[2] + (x[2] - m[2]) * n, c = z(S, -i * .42, o, a, s), l = z(S, i * .34, o + .29 * i, a, s), u = (e) => z(S + (e - 2) * .86, i, o - e % 2 * .08 * i, a, s);
				for (let t = 0; t < 4; t++) {
					let n = u(t), r = u(t + 1);
					L(e, l, r, n, t % 2 ? 0xaa5933 : 0xcf8046), L(e, c, n, r, 0xe8b780);
				}
			}
		}
		u = s;
	}
}
function V(e, t, n, r, i, a, o = 4, s) {
	let c = n[0] - t[0], u = n[1] - t[1], f = n[2] - t[2], p = Math.hypot(c, f), m = Math.hypot(c, u, f);
	if (m < 1e-5) return;
	let h = p ? f / p : 1, g = p ? -c / p : 0, _ = u * g / m, v = p / m, y = -u * h / m, b = s === void 0 ? Math.min(.12, .54 * i / m) : 0, x = (e, n, r) => {
		let i = l * r / o, a = Math.cos(i) * n, s = Math.sin(i) * n, d = e === t ? -b : b;
		return [
			e[0] + h * a + _ * s + d * c,
			e[1] + v * s + d * u,
			e[2] + g * a + y * s + d * f
		];
	};
	for (let c = 0; c < o; c++) {
		let l = x(t, r, c), u = x(t, r, c + 1), f = x(n, i, c + 1), p = x(n, i, c), h = .77 + d(c, o, 54) * .31;
		if (R(e, l, u, f, a, h), R(e, l, f, p, a, h * 1.09), s !== void 0 && L(e, n, p, f, s), o >= 7 && m > 1.5 && r > .15) {
			let r = (e, r) => {
				let i = (i) => {
					let a = l[i] * (1 - r) + u[i] * r, o = p[i] * (1 - r) + f[i] * r, s = a * (1 - e) + o * e;
					return s + (s - (t[i] * (1 - e) + n[i] * e)) * .031;
				};
				return [
					i(0),
					i(1),
					i(2)
				];
			}, i = .23 + d(c, o, 5) * .31, s = .24 + d(c, o, 7) * .43, m = r(.02, s - .12), g = r(i, s + .049);
			R(e, m, g, r(i + .31, s - .11), a, h * .71), R(e, m, r(i - .07, s + .15), g, a, h * 1.32);
		}
	}
}
function re(e, t, n, r, i = 1, a = 0) {
	let o = e.col.length;
	for (let o = 0; o < 6; o++) {
		let s = r + o * l / 6 + .21 * d(o, r, 56), c = n * (4.4 + d(o, r, 11) * 2.9), u = (o % 2 ? 1 : -1) * (.14 + .28 * d(o, r, 35)), f = .77 + .49 * d(r, o, 77), p = z(s, n * .66, i * (.74 + d(o, r, 2) * .46)), m = z(s + u, c * .41, f * (.27 + .49 * n)), h = z(s - .32 * u, c * .73, f * (.09 + .21 * n)), g = z(s - .55 * u, c * 1.18, -.08 - c * .055), _ = (e, t, r) => z(s + 1.57, r * t * n, -.17, e[0], e[2]);
		for (let n of [-1, 1]) {
			let r = _(p, .68, n), i = _(m, .77, n), l = _(h, .32, n), d = n > 0 ? .78 : 1.15, v = (t, r, i, a, o) => n > 0 ? R(e, t, i, r, a, o * d) : R(e, t, r, i, a, o * d);
			if (v(p, m, r, t, 1.11), v(r, m, i, t, .72), a && o % 2 == 0) {
				let e = (e, t, n) => [
					e[0] + (t[0] - e[0]) * n,
					e[1] * (1 - n * .84),
					e[2] + (t[2] - e[2]) * n
				], r = e(m, i, n < 0 ? .41 : .24), o = e(h, l, n < 0 ? .22 : .45);
				v(m, h, r, a, 1.18), v(r, h, o, a, 1.32), v(r, o, i, t, .86), v(i, o, l, t, .91);
			} else v(m, h, i, t, 1.23), v(i, h, l, t, .9);
			let y = z(s - .46 * u, c * .98, .05 * f), b = _(y, .16, n);
			v(h, y, l, t, .99), v(l, y, b, t, .8), v(y, g, b, t, .68);
		}
		o % 2 == 0 && V(e, m, z(s + 1.7 * u, c * .87, -.25), n * .43, .031, t, 3);
	}
	for (let t = o; t < e.col.length; t += 3) e.pos[t + 1] < 0 && (e.col[t] *= .4, e.col[t + 1] *= .44, e.col[t + 2] *= .52);
}
// src/world/crownV2/Crownpine.ts
var { sin: H, cos: U } = Math, ie = class {
	p = [];
	c = [];
	uv = [];
	motion = [];
	index = [];
	leafNormals = [];
	vertex(t, n, r, i, a, o = 0, s = 0) {
		let c = new e.Color(n).multiplyScalar(r);
		return this.p.push(...t), this.c.push(c.r, c.g, c.b), this.uv.push(i, a), this.motion.push(o, s), this.p.length / 3 - 1;
	}
	join(e, t, n = !0) {
		for (let r = 0; r < e.length - +!n; r++) {
			let n = (r + 1) % e.length;
			this.index.push(e[r], e[n], t[r], e[n], t[n], t[r]);
		}
	}
	cap(e, t = !1) {
		for (let n = 1; n < e.length - 1; n++) this.index.push(e[0], e[t ? n + 1 : n], e[t ? n : n + 1]);
	}
	build() {
		let t = new e.BufferGeometry();
		for (let [n, r, i] of [
			[
				"position",
				this.p,
				3
			],
			[
				"color",
				this.c,
				3
			],
			[
				"uv",
				this.uv,
				2
			],
			[
				"treeMotion",
				this.motion,
				2
			]
		]) t.setAttribute(n, new e.Float32BufferAttribute(r, i));
		t.setIndex(this.index), t.computeVertexNormals();
		let n = new e.Vector3();
		for (let e = 0; e < this.leafNormals.length; e += 4) {
			let r = this.leafNormals;
			n.set(r[e + 1], r[e + 2], r[e + 3]).normalize(), t.attributes.normal.setXYZ(r[e], n.x, n.y, n.z);
		}
		return t.computeBoundingBox(), t.computeBoundingSphere(), t;
	}
}, ae = {
	young: {
		height: 7.4,
		girth: .62,
		spread: .56,
		tiers: 6,
		density: .91,
		skirt: .28
	},
	mature: {},
	slender: {
		height: 14,
		girth: .8,
		spread: .74,
		tiers: 10,
		skirt: .3,
		density: .86
	},
	broad: {
		height: 10.6,
		girth: 1.2,
		spread: 1.17,
		tiers: 7,
		bend: .86,
		density: 1.14
	},
	mountain: {
		height: 9,
		girth: .94,
		spread: .92,
		tiers: 7,
		lean: 1.74,
		skirt: .38,
		density: .91
	},
	dense: {
		height: 12.4,
		girth: .93,
		spread: .88,
		tiers: 10,
		density: 1.16,
		skirt: .29
	},
	elder: {
		height: 12,
		girth: 1.28,
		spread: 1.04,
		tiers: 6,
		density: .82,
		skirt: .46,
		lean: .43
	},
	snow: {
		height: 11,
		girth: 1.08,
		spread: .93,
		tiers: 8,
		density: 1.07,
		bend: 1.14,
		skirt: .37
	}
}, oe = [
	3429178,
	4352329,
	5866569,
	8892759,
	0xb2ce69,
	0xb9d977
];
function se(e, t, n, r, i) {
	let { length: a, width: o, droop: s, seed: c, curvature: l = .08, taper: u = .82, pairs: f = 3, spacing: p = 1, fullness: m = 1, irregularity: h = .14, tint: g = 1, wind: _ = 1, palette: v = oe, snow: y = !1 } = i, b = (e) => d(c, e, 847), x = (b(11) - .5) * .22, S = U(n), C = H(n), w = (e) => l * a * H(Math.PI * e) - s * (.64 * e + .36 * e * e), T = r < 2 ? _ * (.71 + b(17) * .34) : 0;
	function E(i, o, s, c, l, u, d) {
		let f = b(d + 40), p = (.29 + .26 * f) * Math.abs(c), m = g * (.85 + .28 * f);
		function _(r, u, d, f, h = !1) {
			let g = i + (o - i) * r, _ = w(g) + d - p * (.52 * r + .48 * r * r) - Math.abs(u) * l * .43, b = s * c * r + u * l + x * g * g * a, E = n + s * r * .67 + u * .26, D = h ? -.28 : .92 - .45 * r - .2 * Math.abs(u), O = g * g * T, k = e.vertex([
				t[0] + a * g * S - b * C,
				t[1] + _,
				t[2] + a * g * C + b * S
			], y && !h && f > 1 ? f >= 4 ? 0xf4f6f7 : 0xa6bfd1 : v[f], m * (.37 + .73 * g) * (h ? .8 : 1), .5 + .41 * u, .024 + .44 * r, O * .34, O * (.38 + .58 * r));
			return e.leafNormals.push(k, U(E) * (.48 + .19 * r), D, H(E) * (.48 + .19 * r)), k;
		}
		let E = _(.46, 0, l * .53, 2), D = _(.43, 0, -l * .66, 0, !0), O = r === 2 ? [_(0, .47, -l * .21, 1), _(0, -.47, -l * .21, 1)] : [_(0, 0, 0, 1)];
		for (let e = 0; e < 2 * u - 1; e++) {
			let t = e / (u - 1) - 1, n = (e % 2 ? .64 : .99) - .17 * Math.abs(t) + h * (b(d * 19 + e) - .5);
			O.push(_(n, t * (e % 2 ? .72 : 1), 0, e % 2 ? 2 : e === u - 1 ? 4 : 3));
		}
		O.forEach((t, n) => {
			let r = O[(n + 1) % O.length];
			e.index.push(E, r, t, D, t, r);
		});
	}
	if (r === 2) {
		E(0, 1, 0, 0, o * .96, 3, 28);
		return;
	}
	let D = r === 0 ? f : Math.max(1, f - 1);
	for (let e = 0; e < D; e++) for (let t of [-1, 1]) {
		let n = e * 2 + t + 5, i = (e / D) ** p, a = .018 + i * .75 + b(n) * .046;
		E(a, a + (.43 + .07 * b(20 + n)) * (1 - .12 * i), t, o * (.96 - i * u * .68) * (.86 + .26 * b(n + 30)), o * (r === 0 ? .46 : .54) * (1 - .36 * i) * m, r === 0 ? 3 : 2, n);
	}
	let O = (r, i, s, c) => {
		let l = x * r * r * a + i * o * m, u = r * r * T, d = e.vertex([
			t[0] + a * r * S - l * C,
			t[1] + w(r) + s * o,
			t[2] + a * r * C + l * S
		], y && c >= 2 ? 0xd2e1ea : v[c], g * (.51 + .5 * r), .5 + i * .6, .03 + r * .44, u * .34, u * (.38 + .58 * r)), f = n + i * .88;
		return e.leafNormals.push(d, U(f), s < 0 ? .17 : 1.32, H(f)), d;
	}, k = [];
	for (let t of r === 0 ? [
		0,
		.38,
		.72
	] : [0, .55]) {
		let n = (.39 - .18 * t) * (r === 0 ? 1 : 1.17), i = [
			O(t, -n, -.13, 1),
			O(t, 0, .16, t === 0 ? 1 : 3),
			O(t, n, -.13, 1)
		];
		k.length ? e.join(k, i) : e.cap(i, !0), k = i;
	}
	let A = O(1, 0, -.03, 4);
	k.forEach((t, n) => e.index.push(t, k[(n + 1) % k.length], A));
}
function ce(t, n = {}) {
	let { seed: r = 66, height: i = 11.2, girth: a = 1, spread: o = 1, density: s = 1, volume: c = 1, tiers: u = 8, bend: f = 1, asymmetry: p = 1, roots: m = !0, wind: h = 1, palette: g = oe, skirt: _ = .38, lean: v = 0 } = {
		...ae[n.habit ?? "mature"],
		...n
	}, y = n.habit === "snow";
	if (!Number.isInteger(t) || t < 0 || t > 4) throw RangeError("Crownpine LOD must be 0–4");
	let b = new ie(), x = (e) => d(e, r, 719), S = (e) => [
		.24 * H(e * 8) * p + v * e * e,
		11.2 * e,
		.19 * e * e * p
	];
	function w(e, n, r, i) {
		let a = [];
		e.forEach(([o, s, c], u) => {
			let d = Array.from({ length: r + 1 }, (a, d) => {
				let f = d / r * l + .09 * u, p = n[u] * (1 + .12 * H(5 * f) + .08 * U(3 * f)), m = p * U(f), g = -p * H(f), _ = i === void 0 ? [
					o + m,
					s,
					c + g
				] : [
					o - m * H(i),
					s + g,
					c + m * U(i)
				];
				return b.vertex(_, s < .15 ? 5325098 : 9527364, (.77 + .23 * U(f * 5)) * (u ? 1 : .61), .01 + .98 * d / r, .515 + .47 * (i === void 0 ? Math.min(1, s / 4.1) : u / (e.length - 1)), t < 2 ? .045 * (s / 11.2) ** 2 * h : 0);
			});
			u && b.join(a, d, !1), a = d;
		}), b.cap(a.slice(1));
	}
	let T = t === 4 ? [0, .51] : t < 2 ? [
		0,
		.045,
		.12,
		.26,
		.42,
		.68,
		.92
	] : [
		0,
		.32,
		.91
	];
	if (w(T.map(S), T.map((e) => a * (.56 * (1 - e) + .32 * Math.exp(-e * 19))), [
		15,
		10,
		6,
		4,
		3
	][t]), m && t < 2) for (let e = 0; e < 7; e++) {
		let n = e * l / 7 + x(e) * .34;
		w([
			.29,
			.62,
			1.18 + x(e + 4) * .21
		].map((e, t) => [
			e * U(n),
			[
				.85,
				.32,
				-.035
			][t],
			e * H(n)
		]), [
			.27,
			.26,
			.048
		].map((e) => e * a), t ? 4 : 7, n);
	}
	if (t >= 3) {
		let e = t === 3 ? 8 : 6, n = t === 3 ? 8 : 4, r = [];
		for (let t = 0; t < n; t++) {
			let i = t / n, a = Array.from({ length: e }, (n, r) => {
				let a = -r * l / e + t * .68, s = x(53 + r + 13 * t), c = o * (3.45 - 3.21 * i) * (.91 + .17 * s) * (t % 2 ? .69 : 1) * (1 + .26 * v * U(a)), [u, d, p] = S(_ - .144 * f + (1 - _ + .144 * f) * i);
				return b.vertex([
					u + c * U(a),
					d + .89 * (x(r + 72 * t) - .5) + (t % 2 ? .27 : -.24),
					p + c * H(a)
				], y ? 0xc7d9e4 : g[t % 2 ? 1 : s > .45 ? 3 : 2], .78 + .2 * i, .4, .25);
			});
			t ? b.join(r, a) : b.cap(a, !0), r = a;
		}
		let i = b.vertex(S(1), y ? 0xffffff : g[4], 1, .5, .38);
		r.forEach((t, n) => b.index.push(t, r[(n + 1) % e], i));
	} else {
		let e = Math.max(2, Math.round(u));
		for (let n = 0; n < e; n++) {
			let i = n / (e - 1), a = Math.max(3, Math.round((7 - 2.6 * i) * s)), u = n * 2.4 + .95 * x(102 + n);
			for (let e = 0; e < a; e++) {
				let s = 23 * n + e, d = u + (e + (x(s) - .5) * .35 * p) * l / a, m = S(_ + (.93 - _) * (1 - (1 - i) ** 1.22) + (.061 - .04 * i) * (x(s + 301) - .5) * p), C = (3.4 - 2.57 * i) * o * (.83 + .31 * x(212 + s)) * (1 + .29 * v * U(d)), T = (1.69 - .75 * i) * f * (.84 + .27 * x(424 + s));
				if (t === 0 && i < .65) {
					let e = (e, t) => [
						m[0] + C * e * U(d),
						m[1] - T * t,
						m[2] + C * e * H(d)
					];
					w([
						e(0, .055),
						e(.29, .145),
						e(.59, .43)
					], [
						.041 * C,
						.028 * C,
						.009 * C
					], 3, d);
				}
				se(b, m, d, t, {
					length: C,
					width: C * 2.64 / a,
					droop: T,
					seed: r * 353 + s,
					curvature: .019 + .054 * x(s + 37),
					tint: .89 + .19 * x(s + 93),
					fullness: c,
					wind: h * (1 - .35 * i),
					palette: g,
					snow: y
				});
			}
		}
		for (let e = 0; e < 5; e++) se(b, S(.951), e * l / 5, t, {
			length: .53,
			width: .32,
			droop: 1.12,
			seed: r + e,
			curvature: 0,
			pairs: 1,
			wind: h * .26,
			palette: g,
			snow: y
		});
		let n = b.vertex(S(1), y ? 0xffffff : g[5], 1, .5, .47), i = Array.from({ length: 10 }, (e, t) => {
			let n = t * l / 10, r = t % 2 ? .15 : .33, [i, a, o] = S(t % 2 ? .955 : .914);
			return b.vertex([
				i + r * U(n),
				a,
				o - r * H(n)
			], y ? 0xe8eef4 : g[t % 2 ? 2 : 4], .96, .5, .32);
		});
		i.forEach((e, t) => b.index.push(e, i[(t + 1) % 10], n));
	}
	let E = b.build();
	E.scale(1, i / E.boundingBox.max.y, 1);
	let D = (t, n = !1) => {
		let r = E.attributes[t], i = n ? new Int8Array(r.array.length) : new Uint8Array(r.array.length);
		for (let e = 0; e < i.length; e++) i[e] = Math.round(Math.min(1, Math.max(n ? -1 : 0, r.array[e])) * (n ? 127 : 255));
		E.setAttribute(t, new e.BufferAttribute(i, r.itemSize, !0));
	};
	return D("normal", !0), D("color"), D("treeMotion"), C(E, "crownpine", r);
}
// src/world/CrownGrowth.ts
var le = typeof location > "u" ? null : new URLSearchParams(location.search), ue = !le?.has("crownV3") && !le?.has("crownV2"), de = {
	young: {
		height: 7.3,
		girth: .63,
		spread: .64,
		skirt: .265,
		lean: .08,
		bend: .76,
		stations: [
			0,
			.19,
			.32,
			.55,
			.75,
			.92,
			1
		],
		radii: [
			.94,
			.73,
			.61,
			.31,
			.14
		]
	},
	mature: {
		height: 11.2,
		girth: 1,
		spread: 1,
		skirt: .337,
		lean: .04,
		bend: 1,
		stations: [
			0,
			.113,
			.294,
			.405,
			.583,
			.724,
			.867,
			1
		],
		radii: [
			1,
			.91,
			.71,
			.46,
			.19
		]
	},
	slender: {
		height: 14.5,
		girth: .84,
		spread: .78,
		skirt: .285,
		lean: -.16,
		bend: 1.04,
		stations: [
			0,
			.135,
			.245,
			.37,
			.55,
			.635,
			.791,
			.91,
			1
		],
		radii: [
			.91,
			.98,
			.69,
			.51,
			.21
		]
	},
	dense: {
		height: 11.6,
		girth: .92,
		spread: .95,
		skirt: .254,
		lean: 0,
		bend: .96,
		stations: [
			0,
			.108,
			.231,
			.363,
			.48,
			.67,
			.773,
			.88,
			1
		],
		radii: [
			1,
			.95,
			.86,
			.58,
			.23
		]
	},
	broad: {
		height: 10.3,
		girth: 1.28,
		spread: 1.2,
		skirt: .415,
		lean: -.32,
		bend: .9,
		stations: [
			0,
			.147,
			.36,
			.49,
			.695,
			.862,
			1
		],
		radii: [
			.95,
			1,
			.83,
			.51,
			.19
		]
	},
	windswept: {
		height: 10.7,
		girth: 1,
		spread: .97,
		skirt: .37,
		lean: 1.94,
		bend: .85,
		stations: [
			0,
			.129,
			.317,
			.52,
			.604,
			.817,
			1
		],
		radii: [
			.91,
			.98,
			.72,
			.46,
			.23
		]
	},
	mountain: {
		height: 8.7,
		girth: 1.13,
		spread: .84,
		skirt: .3,
		lean: -.56,
		bend: 1.2,
		stations: [
			0,
			.148,
			.39,
			.55,
			.81,
			1
		],
		radii: [
			1,
			.8,
			.72,
			.39,
			.17
		]
	},
	elder: {
		height: 12.9,
		girth: 1.36,
		spread: 1.05,
		skirt: .478,
		lean: .68,
		bend: 1.13,
		stations: [
			0,
			.234,
			.41,
			.657,
			.735,
			1
		],
		radii: [
			.78,
			.95,
			.74,
			.66,
			.26
		]
	},
	hero: {
		height: 16.8,
		girth: 1.56,
		spread: 1.47,
		skirt: .35,
		lean: .22,
		bend: 1.02,
		stations: [
			0,
			.105,
			.277,
			.422,
			.594,
			.687,
			.839,
			1
		],
		radii: [
			1,
			.94,
			.8,
			.52,
			.17
		]
	}
}, fe = [
	[
		2180147,
		2512447,
		3700043,
		3636555,
		8431948,
		0xc2cb65
	],
	[
		1653810,
		2381630,
		3173452,
		3177558,
		6857304,
		0xafbf5d
	],
	[
		2376754,
		3430201,
		4945216,
		4686401,
		0x9bb455,
		0xced171
	]
];
function pe(e) {
	let t = e.habit === "snow" ? "mountain" : e.habit ?? "mature", n = de[t], { seed: r = 66, spread: i = n.spread, skirt: a = n.skirt, lean: o = n.lean, bend: s = n.bend, asymmetry: c = 1, density: u = 1, tiers: f = n.stations.length } = e, p = Math.max(2, Math.round(f)), m = (e) => d(e, r, 1229), h = m(902) * l, g = t === "windswept" ? .52 : t === "elder" ? .26 : .11;
	function _(e, r) {
		let a = Math.max(0, Math.min(1, e)) * 4, o = Math.min(3, Math.floor(a)), s = n.radii[o] + (a - o) * (n.radii[o + 1] - n.radii[o]), l = Math.cos(r - (t === "windswept" ? 0 : h) - .52 * e);
		return 3.74 * i * s * (1 + g * c * l);
	}
	return {
		profile: n,
		groups: Array.from({ length: p }, (i, o) => {
			let d = p === n.stations.length ? n.stations[o] : o / (p - 1), f = h + 2.39996 * o + .48 * m(o), g = Math.max(3, Math.round((7 - 2.65 * d) * u * (t === "elder" ? .78 : p > 8 ? .91 : 1)));
			return Array.from({ length: g }, (n, i) => {
				let u = 32 * o + i, p = f + l * (i + .31 * (m(500 + u) - .5) * c) / g, v = Math.sin(p * 2 + .82 * o + h), y = a + (.947 - a) * d + (.039 - .024 * d) * c * (v + .84 * (m(u + 900) - .5)), b = _(d, p) * (.92 + .17 * m(u + 1100) + .046 * v), x = (1.33 - .61 * d) * s * (.89 + .25 * m(u + 671) - .09 * v), S = b * (t === "dense" ? 3.98 : 3.5) / g, C = .5 + .5 * Math.cos(p - h + .6 * o);
				return {
					t: y,
					a: p,
					length: b,
					width: S,
					droop: x,
					palette: e.palette ?? fe[C > .91 ? 2 : +(C < .35)],
					seed: r * 353 + u,
					curvature: .039 + .055 * m(u + 830),
					tint: .78 + .2 * d + .18 * C,
					wind: (e.wind ?? 1) * (1 - .33 * d)
				};
			});
		}),
		reach: _,
		palette: e.palette ?? fe[0]
	};
}
// src/world/Sprays.ts
var { sin: me, cos: he } = Math, ge = [
	2706994,
	4091963,
	6066501,
	7973710,
	0xa1c962,
	0xb9d879
];
function _e(e, t, n, r, i, a) {
	let { length: o, width: s, droop: c, seed: l, tint: u = 1, palette: f = ge, snow: p = !1, wind: m = 1, curvature: h = .068, fullness: g = 1 } = i, _ = i.v4 === !0, v = (e) => d(e, l, 791), y = he(n), b = me(n), x = (v(9) - .5) * .28;
	function S(i, a, l, d, g, S, C = 0) {
		let w = l + o * h * me(i * 3.14) - c * (.22 * i + .78 * i * i), T = a + x * i * i * o, E = r < 2 ? m * (.75 + .25 * v(6)) * i * i : 0, D = n + (_ ? 1.08 : .73) * a / s, O = _ ? (.39 + .61 * i) * (.81 + .19 * C) : .46 + .58 * i, k = e.vertex([
			t[0] + o * i * y - T * b,
			t[1] + w,
			t[2] + o * i * b + T * y
		], d < 0 ? 7754041 : p && d > 1 ? 0xd8e3e8 : f[d], u * O, g, S, E * .3, E * (.3 + C * .63));
		if (d >= 0) {
			let t = _ ? .63 + .16 * C : .55;
			e.leafNormals.push(k, t * he(D), _ ? .96 - .63 * C + .42 * l / s : .94 - .44 * C, t * me(D));
		}
		return k;
	}
	function C(t, n, r) {
		e.index.push(t, n, r, r, n, t);
	}
	if (a !== "B" && r < 2) {
		let t = [];
		for (let n of r === 0 && !_ ? [
			0,
			.34,
			.67,
			.92
		] : [
			0,
			.52,
			.91
		]) {
			let r = o * .023 * (1.05 - n), i = [
				-1,
				0,
				1
			].map((e) => S(n, r * e, e === 0 ? r : -r, -1, .5 + e * .3, .54 + .41 * n));
			t.length && e.join(t, i), t = i;
		}
		e.cap(t);
	}
	if (a === "A") {
		for (let e of [-1, 1]) for (let t = 0; t < 6; t++) {
			let n = .055 + t * .135, r = s * (.82 - .52 * n) * (.81 + .27 * v(t + e + 8)), i = (t, i, a) => S(n + .24 * t - .07 * i, e * (t * r + i * .14 * s), -r * .3 * t * t, a, .45 + .24 * i, .04 + .38 * t, t), a = i(0, 0, 1);
			for (let e = 0; e < 3; e++) {
				let n = i((e + 1) * .29, 0, 2);
				for (let r of [-1, 1]) {
					let o = i(.45 + .27 * e, r * (.73 + .24 * v(e * 14 + t)) * (1 - .22 * e), 3), s = i(.25 + .29 * e, r * .31, 2);
					C(a, s, o), C(a, n, o);
				}
				a = n;
			}
		}
		return;
	}
	function w(e, t, n, i, a, c, l) {
		let u = [], d = _ ? Math.min(n === 0 ? e > 0 ? .38 : r === 0 ? .19 : .33 : .42, .8 / l) : 0, f = r > 0 ? .3 : .4;
		for (let p = 0; p <= l; p++) {
			let m = p === 0 ? d : p / l, h = _ ? p === 0 ? f : p === l ? .48 : .86 : r > 0 && l === 2 ? p === 0 ? .52 : p === 2 ? .45 : 1 : 1, g = [
				-h,
				0,
				h
			].map((r) => {
				let l = e + (t - e) * m - r * n * .18 / o, u = r * i * me(a) - Math.abs(r) * i * (_ ? .48 : .32) - Math.abs(n) * m * m * .32;
				return S(l, n * m + r * i * he(a), u + (_ ? .12 : .065) * s, p === 0 ? 1 : m === 1 ? 4 : 3, 2 + (c % 4 + .008 + .984 * m) / 4, (Math.floor(c / 4) + .5 + .49 * r) / 2, Math.abs(r) * .62 + .38 * m);
			});
			if (p) for (let e = 0; e < 2; e++) C(u[e], u[e + 1], g[e]), C(u[e + 1], g[e + 1], g[e]);
			u = g;
		}
	}
	let T = p ? 7 : _ ? [
		0,
		3,
		4,
		5
	][Math.floor(v(42) * 4)] : Math.floor(v(42) * 6);
	if (a === "B") w(0, 1, 0, s * (_ ? r === 2 ? 1.1 : 1.06 : r === 2 ? 1.11 : 1), _ ? .72 * (v(19) - .5) : .16, r === 2 && !p ? 5 : T, r === 0 ? 4 : 2), r < 2 && i.pairs !== 1 && (!_ || v(32) < .22) && w(.04, .96, 0, s * (_ ? .69 : .71), _ ? v(13) > .5 ? .86 : -.86 : -.83, p ? 7 : 1, r === 0 ? 3 : 2);
	else {
		w(0, 1, 0, s * (_ ? .71 : .55), x, T, 2);
		let e = Math.max(1, Math.round(i.pairs ?? 3));
		for (let t of [-1, 1]) for (let n = 0; n < e; n++) {
			let r = 3 * (n / e) ** (i.spacing ?? 1), a = .06 + r * .22 + (i.irregularity ?? .066) * v(n + t + 13), o = s * t * (.98 - (i.taper ?? .19) * r);
			w(a, a + .38 + .055 * v(7 + n), o, s * (_ ? .38 : .315) * g, -t * (_ ? .26 + .42 * v(n + t + 26) : .53), p ? 7 : n === 2 ? 2 : 6, 1);
		}
	}
}
// src/world/Crownpine.ts
var { sin: ve, cos: ye } = Math, be = class {
	p = [];
	c = [];
	uv = [];
	motion = [];
	index = [];
	leafNormals = [];
	vertex(t, n, r, i, a, o = 0, s = 0) {
		let c = new e.Color(n).multiplyScalar(r);
		return this.p.push(...t), this.c.push(c.r, c.g, c.b), this.uv.push(i, a), this.motion.push(o, s), this.p.length / 3 - 1;
	}
	join(e, t, n = !0) {
		for (let r = 0; r < e.length - +!n; r++) {
			let n = (r + 1) % e.length;
			this.index.push(e[r], e[n], t[r], e[n], t[n], t[r]);
		}
	}
	cap(e, t = !1) {
		for (let n = 1; n < e.length - 1; n++) this.index.push(e[0], e[t ? n + 1 : n], e[t ? n : n + 1]);
	}
	build() {
		let t = new e.BufferGeometry();
		for (let [n, r, i] of [
			[
				"position",
				this.p,
				3
			],
			[
				"color",
				this.c,
				3
			],
			[
				"uv",
				this.uv,
				2
			],
			[
				"treeMotion",
				this.motion,
				2
			]
		]) t.setAttribute(n, new e.Float32BufferAttribute(r, i));
		t.setIndex(this.index), t.computeVertexNormals();
		let n = new e.Vector3();
		for (let e = 0; e < this.leafNormals.length; e += 4) {
			let r = this.leafNormals;
			n.set(r[e + 1], r[e + 2], r[e + 3]).normalize(), t.attributes.normal.setXYZ(r[e], n.x, n.y, n.z);
		}
		return t.computeBoundingBox(), t.computeBoundingSphere(), t;
	}
}, xe = {
	young: {
		height: 7.4,
		girth: .62,
		spread: .56,
		tiers: 6,
		density: .91,
		skirt: .28
	},
	mature: {},
	slender: {
		height: 14,
		girth: .8,
		spread: .74,
		tiers: 10,
		skirt: .3,
		density: .86
	},
	broad: {
		height: 10.6,
		girth: 1.2,
		spread: 1.17,
		tiers: 7,
		bend: .86,
		density: 1.14
	},
	mountain: {
		height: 9,
		girth: .94,
		spread: .92,
		tiers: 7,
		lean: 1.74,
		skirt: .38,
		density: .91
	},
	dense: {
		height: 12.4,
		girth: .93,
		spread: .88,
		tiers: 10,
		density: 1.16,
		skirt: .29
	},
	elder: {
		height: 12,
		girth: 1.28,
		spread: 1.04,
		tiers: 6,
		density: .82,
		skirt: .46,
		lean: .43
	},
	snow: {
		height: 11,
		girth: 1.08,
		spread: .93,
		tiers: 8,
		density: 1.07,
		bend: 1.14,
		skirt: .37
	}
}, Se = [
	2706994,
	4091963,
	4421962,
	5540939,
	8432981,
	0xa6c967
];
function Ce(e, t, n, r, i) {
	_e(e, t, n, r, i, r === 0 ? "C" : "B");
}
var we = typeof location < "u" && new URLSearchParams(location.search).has("crownV2");
function Te(t, n = {}) {
	let r = n.v4 ?? ue, i = {
		...n,
		habit: n.habit === "windswept" ? "mountain" : n.habit === "hero" ? "mature" : n.habit
	};
	if (we && !r) return ce(t, i);
	let a = r ? pe(n) : void 0, { seed: o = 66, height: s = 11.2, girth: c = 1, spread: u = 1, density: f = 1, volume: p = 1, tiers: m = 8, bend: h = 1, asymmetry: g = 1, roots: _ = !0, wind: v = 1, palette: y = Se, skirt: b = .332, lean: x = 0 } = {
		...a?.profile ?? xe[i.habit ?? "mature"],
		...n
	}, S = n.habit === "snow";
	if (!Number.isInteger(t) || t < 0 || t > 4) throw RangeError("Crownpine LOD must be 0–4");
	let w = new be(), T = (e) => d(e, o, 719), E = (e) => [
		.27 * ve(e * 8) * g + x * e * e,
		11.2 * e,
		.19 * e * e * g
	];
	function D(e, n, i, a) {
		let o = [];
		e.forEach(([s, c, u], d) => {
			let f = Array.from({ length: i + 1 }, (o, f) => {
				let p = f / i * l + .09 * d, m = n[d] * (1 + .14 * ve(5 * p) + .095 * ye(3 * p)), h = m * ye(p), g = -m * ve(p), _ = a === void 0 ? [
					s + h,
					c,
					u + g
				] : [
					s - h * ve(a),
					c + g,
					u + h * ye(a)
				];
				return w.vertex(_, c < .15 ? 5325098 : r ? 0xa3653e : 9527364, (.77 + (r ? .33 : .23) * ye(p * 5)) * (d ? 1 : .61), .01 + .98 * f / i, .515 + .47 * (a === void 0 ? Math.min(1, c / 4.1) : d / (e.length - 1)), t < 2 ? .045 * (c / 11.2) ** 2 * v : 0);
			});
			d && w.join(o, f, !1), o = f;
		}), w.cap(o.slice(1));
	}
	let O = r && t >= 2 ? t === 4 ? [
		0,
		.12,
		.51
	] : [
		0,
		.1,
		.38,
		.91
	] : t === 4 ? [0, .51] : t < 2 ? [
		0,
		.045,
		.12,
		.26,
		.42,
		.68,
		.92
	] : [
		0,
		.32,
		.91
	];
	if (D(O.map(E), O.map((e) => c * (.535 * (1 - e) + .34 * Math.exp(-e * 19))), [
		15,
		10,
		6,
		4,
		3
	][t]), _ && t < 2) for (let e = 0; e < 7; e++) {
		let n = e * l / 7 + T(e) * .34;
		D([
			.29,
			.62,
			1.18 + T(e + 4) * .21
		].map((e, t) => [
			e * ye(n),
			[
				.85,
				.32,
				-.035
			][t],
			e * ve(n)
		]), [
			.27,
			.26,
			.048
		].map((e) => e * c), t ? 4 : 7, n);
	}
	if (t >= 3) {
		let e = t === 3 ? 8 : 6, n = t === 3 ? 8 : 4, r = [];
		for (let t = 0; t < n; t++) {
			let i = a ? t % 2 == 0 ? t / n : (t - .6) / n : t / n, o = Array.from({ length: e }, (n, r) => {
				let o = -r * l / e + (a ? Math.floor(t / 2) * .96 + t % 2 * .18 : t * .68), s = T(53 + r + 13 * t), c = a ? a.reach(i, o) * (.96 + .09 * s) * (t % 2 ? .73 : r % 2 ? .94 : 1.07) : u * (3.45 - 3.21 * i) * (.91 + .17 * s) * (t % 2 ? .69 : 1) * (1 + .26 * x * ye(o)), [d, f, p] = E(b - .144 * h + (1 - b + .144 * h) * i);
				if (a) {
					let e = t % 2 == 0, n = e ? r % 2 ? -.38 : .26 : .12, l = E(b - .115 * h + (1 - b + .115 * h) * i), u = a.palette[e ? s > .46 ? 4 : 3 : 2], d = w.vertex([
						l[0] + c * ye(o),
						l[1] + n + .45 * (s - .5),
						l[2] + c * ve(o)
					], S ? 0xc7d9e4 : u, e ? .87 : .62, .4, .25);
					return w.leafNormals.push(d, .79 * ye(o), e ? .85 : .51, .79 * ve(o)), d;
				}
				return w.vertex([
					d + c * ye(o),
					f + .89 * (T(r + 72 * t) - .5) + (t % 2 ? .27 : -.24),
					p + c * ve(o)
				], S ? 0xc7d9e4 : y[t % 2 ? 1 : s > .45 ? 3 : 2], .78 + .2 * i, .4, .25);
			});
			t ? w.join(r, o) : w.cap(o, !0), r = o;
		}
		let i = w.vertex(E(1), S ? 0xffffff : (a?.palette ?? y)[4], 1, .5, .38);
		r.forEach((t, n) => w.index.push(t, r[(n + 1) % e], i));
	} else {
		if (a) {
			for (let e of a.groups) for (let n of e) Ce(w, E(n.t), n.a, t, {
				...n,
				v4: !0,
				fullness: p,
				snow: S
			});
			let e = t === 2 ? 0 : n.habit === "elder" ? 4 : 8;
			for (let t = 0; t < e; t++) {
				let n = (t + .4) / e, r = t * 2.399 + T(134), i = a.reach(n, r) * .59;
				_e(w, E(b + (.97 - b) * n), r, 1, {
					length: i,
					width: i * .78,
					droop: 1.29 - .42 * n,
					seed: o + 457 + t,
					tint: .68,
					wind: v * .31,
					palette: a.palette,
					snow: S,
					pairs: 1,
					v4: !0
				}, "B");
			}
		} else {
			let e = Math.max(2, Math.round(m));
			for (let n = 0; n < e; n++) {
				let r = n / (e - 1), i = Math.max(3, Math.round((7 - 2.6 * r) * f)), a = n * 2.4 + .95 * T(102 + n);
				for (let e = 0; e < i; e++) {
					let s = 23 * n + e, c = a + (e + (T(s) - .5) * .35 * g) * l / i, d = E(b + (.943 - b) * (1 - (1 - r) ** 1.12) + (.059 - .032 * r) * (T(s + 301) - .5) * g), f = (3.64 - 2.82 * r) * u * (.83 + .31 * T(212 + s)) * (1 + .29 * x * ye(c)), m = (1.24 - .47 * r) * h * (.83 + .31 * T(424 + s));
					Ce(w, d, c, t, {
						length: f,
						width: f * 3.18 / i,
						droop: m,
						seed: o * 353 + s,
						curvature: .015 + .064 * T(s + 37),
						tint: .89 + .19 * T(s + 93),
						fullness: p,
						wind: v * (1 - .35 * r),
						palette: y,
						snow: S
					});
				}
			}
			if (t < 2) for (let e = 0; e < 22; e++) {
				let t = (e + .5) / 22, n = E(b + (.946 - b) * t), r = (1.95 - 1.17 * t) * u;
				_e(w, n, e * 2.4, 1, {
					length: r,
					width: r * .63,
					droop: 1.04 - .26 * t,
					seed: o + 803 + e,
					tint: .74,
					wind: v * .36,
					palette: y,
					snow: S,
					pairs: 1
				}, "B");
			}
		}
		for (let e = 0; e < 5; e++) Ce(w, E(.977), e * l / 5, t, {
			v4: r,
			length: r ? .69 : .62,
			width: r ? .46 : .37,
			droop: .92,
			seed: o + e,
			curvature: 0,
			pairs: t === 0 ? r ? 2 : 3 : 1,
			wind: v * .26,
			palette: y,
			snow: S
		});
		let e = w.vertex(E(1), S ? 0xffffff : y[5], 1, .5, .47), i = Array.from({ length: 10 }, (e, t) => {
			let n = t * l / 10, r = t % 2 ? .11 : .21, [i, a, o] = E(t % 2 ? .948 : .939);
			return w.vertex([
				i + r * ye(n),
				a,
				o - r * ve(n)
			], S ? 0xe8eef4 : y[t % 2 ? 2 : 4], .96, .5, .32);
		});
		i.forEach((t, n) => w.index.push(t, i[(n + 1) % 10], e));
	}
	let k = w.build();
	k.scale(1, s / k.boundingBox.max.y, 1);
	let A = (t, n = !1) => {
		let r = k.attributes[t], i = n ? new Int8Array(r.array.length) : new Uint8Array(r.array.length);
		for (let e = 0; e < i.length; e++) i[e] = Math.round(Math.min(1, Math.max(n ? -1 : 0, r.array[e])) * (n ? 127 : 255));
		k.setAttribute(t, new e.BufferAttribute(i, r.itemSize, !0));
	};
	return A("normal", !0), A("color"), A("treeMotion"), C(k, "crownpine", o);
}
// src/world/LeafSpray.ts
function Ee(e, t, n, r, i, a, o) {
	let [s, c, l] = t;
	for (let u = -1; u <= 1; u++) {
		let f = n + u * .83, p = r * (.64 + .46 * d(o, u, 71)), m = p * (.51 * d(o, u, 97) - .52), h = z(f, p, c + m, s, l), g = z(f, p * .47, c + .19 * p + .45 * m, s, l), _ = z(f - 1.57, p * .24, g[1] - .11 * p, g[0], g[2]), v = z(f + 1.57, p * .21, g[1] - .15 * p, g[0], g[2]);
		L(e, t, v, h, i, .94), L(e, t, h, _, i, 1.16), L(e, t, h, v, a), L(e, t, _, h, a, 1.17);
	}
}
// src/world/Finishes.ts
var De = {
	slate: [
		6773604,
		9799569,
		0xb5a59d
	],
	limestone: [
		9470331,
		0xb8aba0,
		0xe1cdb2
	],
	timber: [
		4796461,
		8473134,
		0xb97b46
	],
	lacquer: [
		6430251,
		9839926,
		0xc34043
	],
	iron: [
		3157049,
		5657184,
		9603475
	],
	brass: [
		8605750,
		0xc08138,
		0xefbc5e
	],
	gold: [
		0xb16b23,
		0xf0a734,
		0xffda72
	],
	canvas: [
		0xab8a6f,
		0xead1a6,
		0xffebba
	],
	leather: [
		5451559,
		9522738,
		0xbd7641
	],
	fern: [
		4346667,
		8754223,
		0xbac646
	],
	maple: [
		8201530,
		0xbd3843,
		0xe85b4c
	],
	soil: [
		6309178,
		9530449,
		0xb89370
	],
	sand: [
		0xab6840,
		0xd9a569,
		0xf5d091
	],
	snow: [
		9674688,
		0xccdef1,
		0xf4f7ff
	],
	water: [
		2642279,
		3770265,
		8901333
	],
	crystal: [
		3364506,
		6412782,
		0xc1f4ff
	]
}, Oe = {
	pine: {
		height: 10.4,
		radius: 2.34,
		start: .31,
		drop: .12,
		lean: .38,
		needles: [
			2113336,
			3432518,
			5210952,
			9809749
		]
	},
	fir: {
		height: 11.2,
		radius: 2.21,
		start: .23,
		drop: .43,
		lean: .19,
		needles: [
			1654075,
			2512971,
			4225618,
			9019985
		]
	},
	snowpine: {
		height: 9.4,
		radius: 2.03,
		start: .23,
		drop: .61,
		lean: .23,
		needles: [
			2639960,
			3497829,
			5671048,
			7644049
		]
	},
	cedar: {
		height: 8.3,
		radius: 2.6,
		start: .32,
		drop: .18,
		lean: .5,
		needles: [
			2638911,
			3760202,
			5539420,
			9218143
		]
	},
	larch: {
		height: 10.1,
		radius: 2.16,
		start: .29,
		drop: .29,
		lean: .27,
		needles: [
			4412472,
			5797943,
			8624701,
			0xaac755
		]
	}
}, ke = [
	9646619,
	0xb35419,
	0xe5912f,
	0xf2ca55
];
function Ae(e, t) {
	let [n, r, i, a] = e === "larch" && t ? ke : Oe[e].needles;
	return [
		n,
		r,
		r,
		i,
		i,
		a
	];
}
function je(e, t, n, r, i, a, o, s, c, u = !1, f = !1) {
	let { needles: p, drop: m, lean: h } = Oe[t], g = t === "larch" && u ? ke : p, _ = t === "pine", v = t === "cedar", y = t === "snowpine", b = v ? 6702393 : 7752759, x = d(37, r) * l, S = a * h * (.76 + d(7, r) * .46), C = o + i * s, w = i * (1 - s), T = (e) => z(x, S * (e * .69 - .25 + 1.27 * Math.max(0, e - .56)), C + w * e), E = T(1), D = (e) => a * (_ ? .93 + .17 * Math.sin(e * 5.5) - e * .48 : 1.05 - e * (v ? .63 : .8));
	if (c) {
		let t = [
			0,
			-.26,
			0
		];
		n ? V(e, t, T(n === 2 ? .27 : .02), .261, .152, b, n === 2 ? 3 : 4) : (re(e, b, .24, r, 1, y ? 0xb7cdda : v ? 6320180 : 0), ne(e, t, T(.02), .243, .157, b, r));
	}
	if (n === 2) {
		let t = e.nor.length;
		for (let t = 0; t < 3; t++) {
			let n = t * .313, i = T(n), a = t === 2 ? E : T(n + .51), o = T(n - .07), s = D(n), c = x + t * 2.4 + d(t, r, 17) * .49, u = t === 2 ? 4 : 6, f = (e) => {
				e %= u;
				let n = s * ((e % 2 ? .78 : 1.21) + .17 * d(e, r, t)), a = e % 2 ? .24 : 0;
				return z(c + l * e / u + .15 * Math.sin(r + e), n, i[1] + s * (.28 * d(t, r, e) - m + a * (1 + m) - .14), i[0], i[2]);
			};
			for (let n = 0; n < u; n++) {
				let i = f(n), s = f(n + 1);
				L(e, a, s, i, y ? De.snow[1] : g[2], .64 + .11 * t + .24 * d(n, t, r)), L(e, o, i, s, g[1], .81);
			}
		}
		B(e, t);
		return;
	}
	if (V(e, T(0), T(.56), i * .017, i * .012, b, n ? 3 : 4), V(e, T(.55), T(.95), i * .012, 0, b, 3), c) for (let t = 0; t < (n ? 2 : 5); t++) {
		let i = x + t * 2.4, o = .822 - t * .109 + .098 * d(t, r, 11), s = z(x, -S * .25 * (n ? o : Math.max(0, (o - .56) / .44)), C * o), c = a * (.23 + d(t, r, 86) * .27), l = z(i, c, s[1] + (d(t, r, 38) - .44) * .55, s[0], s[2]);
		!n && t === 0 ? (V(e, s, l, .096, .048, b, 3), V(e, l, z(i - .23, c * 1.58, l[1] + .34, s[0], s[2]), .052, 0, b, 3), V(e, l, z(i + .46, c * 1.19, l[1] + .24, s[0], s[2]), .048, 0, b, 3)) : V(e, s, l, .097, 0, b, 3);
	}
	let O = T(.83), k = T(.74), A = (e) => z(x + e * l / 3, a * (_ ? .23 : .19), O[1] - e % 2 * w * .05, O[0], O[2]);
	for (let t = 0; t < 3; t++) {
		let n = A(t), r = A((t + 1) % 3);
		L(e, E, r, n, y ? 0xebf4fa : g[2], .86 + t * .08), L(e, k, n, r, g[1]);
	}
	let j = e.nor.length;
	for (let t = 0; t < 3; t++) {
		let n = .08 + t * .25, i = T(n), a = T(n + .31), o = T(n - .087), s = (e) => {
			e %= 4;
			let a = D(n) * (.63 + .19 * d(e, r, t)), o = i[1] + a * (.18 * d(t, e, r) - .38 * m - .05);
			return z(x + t * 2.4 + e * l / 4, a, o, i[0], i[2]);
		};
		for (let n = 0; n < 4; n++) {
			let r = s(n), i = s(n + 1);
			L(e, a, i, r, y ? 0xd7e3ec : g[1 + n % 2], .85 + t * .054), L(e, o, r, i, y ? g[2] : g[1]);
		}
	}
	B(e, j);
	let M = v ? 14 : _ ? 16 : 17;
	for (let a = 0; a < M; a++) {
		let o = a / (M - 1), s = .81 * o + .071 * (d(a, r, 183) - .39), c = x + a * 2.4 + d(a, r, 7) * .48, l = Math.cos(c - x), u = D(s) * (.79 + .37 * d(a, r, 5) + l * h * .43), p = T(s), S = u * Math.cos(c), C = u * Math.sin(c), E = (e, t, n) => [
			p[0] + e * S - t * C,
			p[1] + n,
			p[2] + e * C + t * S
		], O = .79 + .23 * d(a, r, 83) + o * .17, k = (d(a, r, 39) - .49) * .48 - m + o * .14, A = (v ? .56 : _ ? .42 : .54) + d(a, r, 42) * .19, j = _ && !n ? (.12 + .21 * d(a, r, 29)) * (1 - o) : 0, N = (d(a, r, 52) - .5) * .72 * A, P = (d(a, r, 61) - .5) * .34, ee = w * (_ ? .076 : v ? .061 : y ? .107 : .086) * (1 - o * .3), F = (e, t = 0, n = 0) => E(j + (1.13 - j) * e, N * e + t, ee * Math.sin(Math.PI * e) + u * (k * e + P * t + n - j * .23 * (1 - e)));
		j > 0 && V(e, p, F(0), i * (.009 - o * .005), 0, b, 3);
		let te = e.nor.length, I = (t, n, r, i, a, o) => {
			let s = e.col.length;
			L(e, t, n, r, i, O * o), L(e, n, t, r, a, O * (y ? .97 : 1.1));
			for (let t = s; t < e.col.length; t++) e.col[t] *= (t - s) % 9 < 6 ? .82 : 1.26;
		}, R = n ? 2 : 3;
		for (let e of [-1, 1]) {
			let i = (_ ? .083 : v ? -.08 : t === "larch" ? -.105 : y ? -.28 : -.185) * (.59 + d(a, r, 24 + e));
			for (let t = 0; t < R; t++) {
				let s = t / R, c = (t + 1) / R, l = .91 + .22 * d(a, t, r + e), u = A * e * (1 - .59 * s) * (.83 + .34 * d(r, a * 5 + t, e)), p = F(s), m = F(c), h = y && t > 0 && d(r + a, e, t) > .48 + .36 * o, _ = y && !h ? t === 0 ? 0xe3eff9 : De.snow[1] : g[2];
				if (n) {
					let t = F(.61, A * e * (1.08 + .2 * d(a, r, 51 + e)), i - .12);
					e > 0 ? I(m, p, t, _, g[1], l) : I(p, m, t, _, g[1], l);
					continue;
				}
				let v = F(c + .09, u, i - .08 * s), b = F(s + .073, u * .63, i * .62 - .108), x = y && !h ? 0xeaf4fb : g[t === 2 && a % 2 ? 3 : 2];
				if (e > 0 ? (I(m, p, b, _, g[0], l), I(m, b, v, x, g[1], l)) : (I(p, m, b, _, g[0], l), I(b, m, v, x, g[1], l)), f && t > 0) {
					let n = .13 + .18 * d(a + e, r, t), o = F(c + .16, u * (1 + n), i - (y ? .29 : .12)), s = F(c + .21, u * .84, i + (y ? -.04 : .07)), l = F(c + .31, u * .99, i - (y ? .26 : .06)), f = e > 0 ? v : m, p = e > 0 ? m : v;
					I(f, p, s, x, g[1], 1), I(f, s, l, h ? g[2] : x, g[1], 1.08), e > 0 ? I(f, l, o, g[2], g[0], 1.03) : I(l, p, o, g[2], g[0], 1.03);
				}
				if (t < 2) {
					let n = F(c - .11, u * 1.25, i - .19), r = F(c + .09, u * 1.34, i - (y ? .28 : .16)), o = F(c + .19, u * .94, i + (y ? -.17 : .03)), s = y && !h ? De.snow[1] : g[(a + t) % 3 ? 2 : 3];
					e > 0 ? (I(b, n, v, x, g[1], 1.03), I(n, r, v, s, g[1], 1.11), I(v, r, o, x, g[0], 1.13)) : (I(n, b, v, x, g[1], 1.03), I(r, n, v, s, g[1], 1.11), I(r, v, o, x, g[0], 1.13));
				}
			}
		}
		B(e, te);
	}
}
function Me(e, t, n, r = 0, i = !1, a = "close") {
	let { height: o, radius: s, start: c } = Oe[t], l = r % 2 != 0;
	je(e, t, n, r, o * (l ? 1.09 : .96), s * (l ? .91 : 1.05), 0, c + (l ? t === "pine" ? .11 : .05 : 0), !0, i, a === "hero");
}
// src/world/ElderFig.ts
var W = 5518395, Ne = 8544329, Pe = [
	2383445,
	2653281,
	5220980,
	9817956
], Fe = [
	6369348,
	0x9c3741,
	0xdb632b,
	0xffad49
];
function Ie(e, t, n, r, i, a, o, s = !1) {
	let c = e.nor.length, [u, f, p] = t, m = [
		10,
		6,
		4
	][o], h = l * d(a, 17), g = z(h, .23 * n, f + r, u, p), _ = [
		u,
		f - r * .66,
		p
	], v = (e, t, i, a = 0) => z(h + e * l / m + a, t * n, f + r * i, u, p), y = (e) => v(e % m, .76 + d(e % m, a, 4) * .46, d(e % m, a, 2) * .61 - .39);
	for (let t = 0; t < m; t++) {
		let r = y(t), c = y(t + 1), u = .74 + d(t, a, 3) * .44;
		if (o === 1 && n > 3.5 && t % 2 == 0) {
			let n = v(t + .54, 1.06, -.4 - .27 * d(t, a, 7));
			L(e, _, r, n, i[0], u), L(e, _, n, c, i[1], u), L(e, g, c, n, i[1], u), L(e, g, n, r, i[2], u * 1.16);
			continue;
		}
		if (L(e, _, r, c, i[t % 3 ? 0 : 1], u), o) {
			L(e, g, c, r, i[t % 3 ? 2 : 3], u);
			continue;
		}
		let f = v(t, .66, .55, .23), p = v(t + 1, .66, .55, .23);
		L(e, g, p, f, i[3], u), L(e, f, c, r, i[1], u), L(e, f, p, c, i[2], u);
		let b = v(t + .48, .97, .08), x = v(t + .29, 1.13, -.32 - .43 * d(a, t, 39));
		L(e, f, b, x, i[2], u), L(e, f, x, r, i[2], u * .94), L(e, r, x, b, i[1], u), (s || t % 4 == 0) && Ee(e, x, h + (t + .3) * l / m, n * .16, i[2], i[1], a + t);
		let S = v(t + .25, .85, .55), C = v(t + .06, 1.1, .21);
		L(e, r, S, C, i[3], u), L(e, C, S, r, i[2], u);
	}
	if (B(e, c), !o) for (let t = 0; t < m; t += 2) Ie(e, v(t, .78, .11), n * (.38 + .18 * d(a, t, 9)), r * .82, i, a + t, 1);
}
function Le(e, t, n, r) {
	let [i, a, o] = t, s = z(r, .62, a - n * .47, i, o), c = z(r + 1.74, .28, a - n, i, o);
	V(e, t, s, .11, .074, 3364672, 3), V(e, s, c, .074, .043, 4560495, 3);
	for (let t = 0; t < 5; t++) {
		let s = t * .18 + .08, c = z(r, .62 * s, a - n * .47 * s, i, o), l = z(r + 2.4 * t, .45, c[1] - .58, c[0], c[2]), u = z(r + 2.4 * t + .67, .28, c[1] - .25, c[0], c[2]);
		L(e, c, l, u, 7781488), L(e, u, l, c, 3314290);
	}
	let u = [
		c[0],
		c[1] - 1.14,
		c[2]
	], d = (e) => z(r + e * l / 4, .28, c[1] - .61, c[0], c[2]);
	for (let t = 0; t < 4; t++) L(e, c, d(t + 1), d(t), 3725748, 2), L(e, u, d(t), d(t + 1), 8388607, 4);
}
function Re(e, t, n, r, i = "close") {
	let a = n * 2.4, o = r ? Fe : Pe, s = [
		0,
		-.32,
		0
	], c = [
		.13,
		4.65,
		-.19
	];
	if (t || re(e, W, .59, n, 2.74), t === 2) V(e, s, c, .65, .51, W, 3);
	else if (t ? V(e, s, c, .63, .52, W, 4) : ne(e, s, c, .63, .52, W, n), !t) for (let t = 0; t < 5; t++) {
		let n = a + t * l / 5, r = z(n, 1.69, -.28), i = z(n + .39, .63, 1.49);
		V(e, r, i, .23, .34, t % 2 ? W : Ne, 5), V(e, i, z(n + 1.16, .37, 5.01), .34, .22, W, 5);
	}
	for (let r = 0; r < 3; r++) {
		let s = a + 2.15 * r, l = [
			24.8,
			19.5,
			16.2
		][r], u = r === 0 ? 3.4 : 7.6 + d(r, n, 6) * 2, f = z(s - .99, 4.65, 9.4 - r * .86), p = z(s - .38, u * .96, l - 4.2), m = z(s, u, l);
		if (t === 2) r === 0 ? V(e, c, m, .57, .28, W, 3) : (V(e, c, f, .57, .44, W, 3), V(e, f, m, .44, .28, W, 3));
		else {
			let a = t ? 3 : 7, h = z(s - 1.43, 2.37, 6.1 - r * .18), g = z(s - .92, u * .68, 12.9 - r * .83);
			V(e, c, h, .64, .62, W, a), V(e, h, f, .62, .57, W, a), V(e, f, g, .57, .53, W, a), V(e, g, p, .54, .45, W, a), V(e, p, m, .46, .27, W, a);
			let _ = z(s - 1.2, u + 1.2, l - 4.5), v = z(s - 1.12, u - .17, l - 6);
			if (V(e, f, v, .26, .185, Ne, t ? 3 : 5), V(e, v, _, .19, .08, W, t ? 3 : 4), Ie(e, _, 3.69, 1.95, o, n + 9 + r, t, i === "hero"), !t) {
				for (let t = 0; t < 6; t++) {
					let i = s + t * 1.05;
					Le(e, z(i, 4.4, l - .25, m[0], m[2]), 4.1 + d(t, n, r) * 5.9, i);
				}
				let t = z(s + .31, 4.6, l - 6.7);
				V(e, g, t, .29, .22, Ne, 5), V(e, t, m, .225, .14, Ne, 5);
				for (let t of [
					f,
					p,
					v
				]) for (let a = 0; a < (i === "hero" ? 8 : 5); a++) {
					let i = s + a * 2.4, [c, l, u] = t, f = z(i, .72, l + .84, c, u), p = z(i, 1.16, l + .4 + d(a, r, n), c, u);
					for (let n of [-1, 1]) {
						let r = z(i + .24 * n, .73, l + .6, c, u);
						L(e, t, f, r, o[2]), L(e, f, p, r, o[3]), L(e, r, p, f, o[1]), L(e, r, f, t, o[1]);
					}
				}
			}
		}
		Ie(e, m, r ? 6.6 : 8.4, r ? 3.1 : 3.8, o, n + r, t, i === "hero");
	}
}
// src/world/Wisteria.ts
var G = 6506049, ze = [
	2114873,
	2910032,
	6135125,
	0xa1c95d
], Be = [
	5846839,
	0x9e573a,
	0xcf813a,
	0xffc75b
];
function Ve(e, t, n, r, i, a, o, s) {
	let [c, u, f] = t, [p, m, h] = u, g = o ? .14 + .135 * d(i, 41) : .13, _ = n + 1.7 + d(i, 12) * 2.3, v = z(_, .085 * r, m - r, p, h), y = (e) => {
		let t = a ? .18 : .28;
		return [
			p + (e[0] - p) * t,
			m + (e[1] - m) * t,
			h + (e[2] - h) * t
		];
	}, b = [
		u,
		y(f),
		y(c)
	], x = (e, t, a) => z(n + e % 3 * l / 3 + t, a * g, m - (t + .13 * d(i, e % 3, 6)) * r, p + .08 * Math.cos(n), h + .08 * Math.sin(n)), S = z(_, .12, m - .78 * r, p, h);
	for (let t = 0; t < 3; t++) {
		let c = .84 + d(t, i) * .46, u = b[t], f = b[(t + 1) % 3];
		if (a) {
			if (L(e, S, u, f, t === 0 ? 0xcb96f8 : 9656789, c), t === 0) {
				let t = z(n + 1.12, .21, S[1] + .33, S[0], S[2]);
				L(e, u, t, v, 0xf3bcff, c), L(e, v, t, u, 0xb78dfb, c);
			}
			continue;
		}
		let y = o ? .25 : .52, C = x(t, y, 1), w = x(t + 1, y, 1);
		if (L(e, C, u, f, o ? 7751595 : s[1], c), L(e, C, f, w, o ? 9853135 : s[2], c), !o) {
			L(e, v, C, w, t === 0 ? 0xbc85ed : 8737732, c);
			continue;
		}
		let T = x(t, .56, .59), E = x(t + 1, .56, .59);
		L(e, T, C, w, 0xa875df, c), L(e, T, w, E, 9854413, c), L(e, S, T, E, 0xbc86ef, c);
		let D = n + (t + .5) * l / 3, O = z(D, 1.48 * g, C[1] - .05 * r, p, h), k = z(D + .42, 1.91 * g, C[1] - .13 * r, p, h), A = z(D + .77, 1.32 * g, T[1] - .12 * r, p, h);
		L(e, O, u, f, s[t === 1 ? 1 : 2], c), L(e, k, C, w, t === 1 ? 0xd39af9 : 0xd098ff, c), L(e, A, T, E, t === 1 ? 0xd49dff : 0xffdcff, t === 1 ? c : 1.86);
		let j = z(D, 1.98 * g, m - (.52 + .39 * d(i, t, 46)) * r, p, h), M = z(D + .27, 1.89 * g, j[1] - .18, p, h);
		if (L(e, C, k, j, 0xae74e9, c), L(e, j, k, C, 8670647, c), L(e, k, M, j, 0xe6afff, 1.47), L(e, j, M, k, 0xd196ff, 1.39), t === 0) {
			let t = z(_ + 1.6, .13, S[1] - .18, S[0], S[2]);
			L(e, T, t, S, 0xc78df3, c), L(e, S, t, v, 0xeab5ff, c), L(e, S, t, T, 0xa870dc, c), L(e, v, t, S, 0xeab5ff, c);
		}
	}
}
function He(e, t, n, r, i, a, o, s = !1) {
	let c = e.nor.length, [u, f, p] = t, m = l * d(i, 19), h = z(m, .18 * n, f + r, u, p), g = z(m + 2.6, .13 * n, f - (a === 2 ? 2.18 : r * .63), u, p), _ = (e) => {
		e %= 12;
		let t = n * (.88 + d(i, e, 51) * .22 + (a === 2 ? .16 : a === 1 ? .08 : 0));
		return z(m + e * l / 12, t, f - r * (d(i, e, 18) * .34 - .03), u, p);
	}, v = (e) => z(m + e % 12 * l / 12, n * .67, f + r * (.48 + d(i, e % 12, 3) * .32), u, p), y = a === 2 ? 3 : 2;
	for (let t = 0; t < 12; t += y) {
		let r = _(t), c = _(t + y), b = .82 + d(t, i, 41) * .34;
		if (a) {
			if (L(e, g, r, c, a === 2 ? 9462714 : o[0], b), L(e, h, c, r, o[2], b), a === 2) continue;
			L(e, z(m + (t + 1) * l / 12, n * 1.03, f - .63 - d(i, t, 6) * .62, u, p), r, c, o[1], b);
		} else {
			let a = v(t), f = v(t + 2), y = _(t + 1);
			L(e, g, r, y, o[0], b), L(e, g, y, c, o[1], b), L(e, r, a, y, o[1], b), L(e, y, a, f, o[2], b), L(e, y, f, c, o[1], b), L(e, h, f, a, o[3], b);
			let x = m + (t + 1) * l / 12, S = z(x - .09, n * 1.11, y[1] - .58 - d(i, t, 9) * .8, u, p);
			L(e, S, r, a, o[2], b), L(e, S, a, y, o[3], b), L(e, a, r, S, o[1], b), L(e, y, a, S, o[1], b), (s || t % 6 == 0) && Ee(e, y, x, n * .27, o[2], o[0], i + t), s && Ee(e, a, x - .47, n * .26, o[3], o[1], i - t), Ve(e, [
				r,
				y,
				c
			], x, .93 + d(i, t, 6) * 1.38, i + t, 0, !1, o);
		}
		let x = m + t * l / 12, S = Math.min(r[1] - 3.15, 1.95 + d(i, t, 36) * 1.92), C = a ? 2 : 1;
		Ve(e, [
			_(t + 12 - C),
			r,
			_(t + C)
		], x, S, i + t, a, !0, o);
	}
	B(e, c);
}
function Ue(e, t, n, r, i = "close") {
	let a = n * 2.4, o = r ? Be : ze, s = [
		0,
		-.28,
		0
	], c = z(a, .38, 3.24), u = z(a + 2.27, .64, 5.68), f = z(a + 3.58, .68, 8.44), p = z(a + 1.12, .76, 11.45);
	if (t === 2) V(e, s, p, .45, .15, G, 3);
	else if (t || re(e, G, .37, n, 1.67), t ? V(e, s, c, .46, .36, G, 3) : ne(e, s, c, .46, .36, G, n), V(e, c, u, .36, .28, G, t ? 3 : 6), t) V(e, u, p, .29, .09, G, 3);
	else {
		V(e, u, f, .29, .22, G, 6), V(e, f, p, .22, .09, G, 5);
		let t = z(a, .51, .04);
		for (let n = 1; n <= 8; n++) {
			let r = n / 8, i = z(a + r * l, .454 - .16 * r, r * 3.54, c[0] * r, c[2] * r);
			V(e, t, i, .166 - .08 * r, .156 - .08 * r, 7754568, 3), t = i;
		}
	}
	for (let r = 0; r < 5; r++) {
		let s = a + r * 2.4 + .21 * d(n, r, 8), l = 3.51 - .26 * r + .29 * d(r, n, 21), m = 7.02 + r * .82 + d(n, r, 1) * .29, h = z(s, l, m), g = r < 2 ? c : r === 4 && !t ? f : u;
		if (t === 2) {
			let t = z(a + 1.12, .76 * g[1] / p[1], g[1]), n = [
				t[0],
				t[1] + .53,
				t[2]
			];
			L(e, t, n, h, G), L(e, n, t, h, G);
		} else if (t === 1) V(e, g, h, .2, .07, G, 3);
		else {
			let t = z(s - .56, l * .44, g[1] + (m - g[1]) * .52), n = z(s - .23, l * .92, m - 1.55), r = z(s + .34, l + .78, m);
			V(e, g, t, .225, .18, G, 5), V(e, t, n, .18, .115, G, 4), V(e, n, h, .115, .06, G, 4), V(e, n, r, .082, .033, G, 3);
		}
		He(e, h, 2.11 + .37 * d(n, r, 8), 1.53, n + r * 17, t, o, i === "hero");
	}
	He(e, p, 2.86, 1.81, n + 85, t, o, i === "hero");
}
// src/world/BotanicalProfiles.ts
var We = [
	"lilac",
	"apple",
	"cherry"
], Ge = [
	"pine",
	"fir",
	"snowpine",
	"cedar",
	"larch"
], Ke = (e) => Ge.some((t) => t === e), qe = [
	1195837,
	1470554,
	5284686,
	0xbedf52
], Je = [
	1654325,
	3307064,
	8236086,
	0xd4df4e
], Ye = [
	7743541,
	0xc0411e,
	0xf7811c,
	0xffce38
], Xe = [
	6628688,
	0xa42a68,
	0xea5388,
	0xffb8b7
], Ze = [
	7614760,
	0xbf551d,
	0xe99913,
	0xffdd54
], Qe = [
	4461901,
	8530846,
	0xbd61db,
	0xf1b5ff
];
function K(e, t, n, r, i, a, o, s, c, l, u) {
	return {
		h: e,
		w: t,
		n,
		rise: r,
		taper: i,
		turn: a,
		bark: o,
		tile: s,
		leaf: c,
		fall: l,
		pendant: u
	};
}
var $e = {
	oak: K(9.8, 4.95, 10, .59, .53, .86, 8998961, 0, Je, Ze),
	broad: K(7.6, 3.52, 8, .57, .64, .63, 8671282, 0, Je, Ye),
	maple: K(8.1, 4.02, 9, .67, .46, 1.13, 7617323, 1, Ye, Ze),
	birch: K(9.6, 2.18, 9, .64, .34, .34, 0xd7c6ab, 3, [
		4413225,
		7968311,
		0xaac441,
		0xe9ea79
	], Ze),
	olive: K(4.6, 2.63, 7, .54, .32, .94, 7626824, 9, [
		2440760,
		5402183,
		8756314,
		0xb9cb76
	]),
	jungle: K(12, 5.23, 10, .51, .58, .57, 6373426, 2, qe, void 0, Je),
	cypress: K(8.6, 1.24, 12, .8, .59, .14, 6702648, 9, [
		1126195,
		2052416,
		3765837,
		8302171
	]),
	wisteria: K(13.2, 6.7, 10, .54, .46, 1.12, 6830152, 2, qe, Ze, Qe),
	elderFig: K(28.6, 15.4, 13, .59, .42, 1.43, 7815982, 0, qe, Ze, Je),
	lilac: K(10, 4.38, 9, .57, .53, 1.07, 6828098, 4, Xe, void 0, Qe),
	cherry: K(9.6, 4.64, 10, .48, .38, .8, 7616066, 4, [
		8464714,
		0xca4563,
		0xff8595,
		0xffd5c4
	]),
	apple: K(9, 3.53, 7, .61, .45, .97, 8210481, 0, Je, Ze),
	palm: K(8.2, 3.55, 11, .24, .12, .82, 9658679, 8, qe),
	dead: K(6.73, 2.58, 7, .66, .64, .68, 6833974, 10, Je),
	cactus: K(2.82, .84, 3, .56, .51, .19, 6329163, 15, Je)
}, et = [...Object.keys($e), ...Ge], tt = [
	"young",
	"mature",
	"broad",
	"slender",
	"dense",
	"elder",
	"windswept",
	"hero"
], nt = {
	young: [
		.71,
		.66,
		-2,
		.06,
		.07,
		.58
	],
	mature: [
		1,
		1,
		0,
		0,
		0,
		1
	],
	broad: [
		.91,
		1.21,
		1,
		-.05,
		-.04,
		.87
	],
	slender: [
		1.19,
		.73,
		-1,
		.035,
		.12,
		.55
	],
	dense: [
		1.01,
		1.06,
		2,
		0,
		-.07,
		1.14
	],
	elder: [
		1.07,
		.93,
		-3,
		-.14,
		.1,
		1.38
	],
	windswept: [
		.94,
		.97,
		-1,
		.29,
		-.06,
		.84
	],
	hero: [
		1.16,
		1.28,
		2,
		.07,
		-.08,
		1.62
	],
	mountain: [
		.92,
		.81,
		-1,
		-.15,
		.03,
		1.2
	]
};
function rt(e) {
	let t = (t) => e.getAll(t).flatMap((e) => e.split(",")), n = t("botanical"), r = t("legacyTree");
	return new Set(et.filter((e) => (n.includes(e) || n.includes("all")) && !r.includes(e)));
}
var it = new URLSearchParams(typeof location > "u" ? "" : location.search), at = it.getAll("botanicalV2").includes("oak") && !it.getAll("legacyTree").some((e) => e.split(",").includes("oak")), ot = it.getAll("botanicalV3").includes("oak") && !it.getAll("legacyTree").some((e) => e.split(",").includes("oak"));
function st(e) {
	let t = e.get("oakV4");
	if (e.getAll("legacyTree").some((e) => e.split(",").includes("oak"))) return;
	if (e.get("oakV7") === "master") return "7";
	if (e.get("oakV6") === "master") return "6";
	let n = e.get("oakV5");
	return n === "A" || n === "B" || n === "C" ? `5${n}` : t === "A" || t === "B" || t === "C" ? t : void 0;
}
var ct = st(it) ?? (ot ? "v3" : at), lt = rt(it);
ct && lt.add("oak"), it.has("leafFall");
var ut = !it.has("originalTrees") && it.get("vegetation") !== "legacy", dt = new Set(it.getAll("legacyTree").flatMap((e) => e.split(","))), ft = new Set(lt);
if (ut) for (let e of [
	"broad",
	"birch",
	...We
]) dt.has(e) || ft.add(e);
var pt = !it.has("originalTrees") && it.get("vegetation") !== "legacy", mt = new Set(lt);
if (pt) for (let e of et) e !== "cactus" && !dt.has(e) && mt.add(e);
ut && !dt.has("maple") && lt.has("maple");
// src/world/Geo.ts
function ht(e) {
	let t = e.index ? e.toNonIndexed() : e;
	return t.computeVertexNormals(), t;
}
function gt() {
	let t = [-.5, -.5], n = [.5, -.5], r = [0, .5], i = [], a = (e, t, n, r) => i.push(...e, ...t, ...n, ...e, ...n, ...r), o = .5, s = -.5;
	a([
		t[0],
		t[1],
		o
	], [
		r[0],
		r[1],
		o
	], [
		r[0],
		r[1],
		s
	], [
		t[0],
		t[1],
		s
	]), a([
		r[0],
		r[1],
		o
	], [
		n[0],
		n[1],
		o
	], [
		n[0],
		n[1],
		s
	], [
		r[0],
		r[1],
		s
	]), a([
		t[0],
		t[1],
		s
	], [
		n[0],
		n[1],
		s
	], [
		n[0],
		n[1],
		o
	], [
		t[0],
		t[1],
		o
	]), i.push(t[0], t[1], o, n[0], n[1], o, r[0], r[1], o), i.push(n[0], n[1], s, t[0], t[1], s, r[0], r[1], s);
	let c = new e.BufferGeometry();
	return c.setAttribute("position", new e.BufferAttribute(new Float32Array(i), 3)), c.computeVertexNormals(), c;
}
var _t = {
	box: ht(new e.BoxGeometry(1, 1, 1)),
	cyl: ht(new e.CylinderGeometry(.5, .5, 1, 8)),
	cyl6: ht(new e.CylinderGeometry(.5, .5, 1, 6)),
	cone: ht(new e.ConeGeometry(.5, 1, 6)),
	cone4: ht(new e.ConeGeometry(.5, 1, 4)),
	ico: ht(new e.IcosahedronGeometry(.5, 0)),
	ico1: ht(new e.IcosahedronGeometry(.5, 1)),
	prism: gt(),
	cyl16: ht(new e.CylinderGeometry(.5, .5, 1, 16)),
	dome: ht(new e.SphereGeometry(.5, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
	cooling: vt()
};
function vt() {
	let t = [], n = [];
	for (let n = 0; n <= 10; n++) {
		let r = n / 10, i = .34 + .16 * ((r - .75) / .75) ** 2;
		t.push(new e.Vector2(i, r - .5));
	}
	for (let r = 10; r >= 0; r--) n.push(new e.Vector2(t[r].x - .012, t[r].y));
	return yt([new e.LatheGeometry(t, 24), new e.LatheGeometry(n, 24)]);
}
function yt(t) {
	let n = [];
	for (let e of t) {
		let t = e.index ? e.toNonIndexed() : e;
		n.push(...t.attributes.position.array);
	}
	let r = new e.BufferGeometry();
	return r.setAttribute("position", new e.BufferAttribute(new Float32Array(n), 3)), r.computeVertexNormals(), r;
}
var bt = new e.Vector3(), xt = new e.Vector3(), St = new e.Matrix3(), Ct = new e.Matrix4(), wt = new e.Quaternion(), Tt = new e.Euler(), Et = new e.Vector3(), Dt = new e.Vector3(), Ot = new e.Color(), kt = class t {
	static geometryEnabled = !0;
	pos = [];
	nor = [];
	col = [];
	add(e, n, r, i = .22) {
		if (!t.geometryEnabled) return this;
		let a = typeof r == "number" ? Ot.set(r) : r, o = e.attributes.position, s = e.attributes.normal;
		St.getNormalMatrix(n);
		for (let e = 0; e < o.count; e++) {
			let t = o.getY(e);
			bt.fromBufferAttribute(o, e).applyMatrix4(n), xt.fromBufferAttribute(s, e).applyMatrix3(St).normalize(), this.pos.push(bt.x, bt.y, bt.z), this.nor.push(xt.x, xt.y, xt.z);
			let r = 1 - i * (.5 - t);
			this.col.push(a.r * r, a.g * r, a.b * r);
		}
		return this;
	}
	prim(e, t, n, r, i, a, o, s, c = 0, l = 0, u = 0, d = .22) {
		return wt.setFromEuler(Tt.set(c, l, u, "YXZ")), Ct.compose(Et.set(t, n, r), wt, Dt.set(i, a, o)), this.add(e, Ct, s, d);
	}
	box(e, t, n, r, i, a, o, s = 0, c = 0, l = 0) {
		return this.prim(_t.box, e, t, n, r, i, a, o, s, c, l);
	}
	get vertexCount() {
		return this.pos.length / 3;
	}
	build() {
		let t = new e.BufferGeometry();
		return t.setAttribute("position", new e.BufferAttribute(new Float32Array(this.pos), 3)), t.setAttribute("normal", new e.BufferAttribute(new Float32Array(this.nor), 3)), t.setAttribute("color", new e.BufferAttribute(new Float32Array(this.col), 3)), t.computeBoundingSphere(), t.computeBoundingBox(), t;
	}
};
new e.Color(), new e.Color();
// src/world/Forest.ts
var At = {
	broad: {
		height: 7.6,
		spread: 3.32,
		depth: 2.2,
		forks: 6,
		wood: 7557177,
		colors: [
			2182201,
			3764782,
			7974448,
			0xb9db40
		],
		autumn: [
			9650465,
			0xb66a1d,
			0xe19823,
			0xffcc4c
		]
	},
	oak: {
		height: 9.8,
		spread: 4.75,
		depth: 2.5,
		forks: 8,
		wood: 7554354,
		colors: [
			1656114,
			3236649,
			7709994,
			0xc2de38
		],
		autumn: [
			7812901,
			0xb45420,
			0xe27c29,
			0xffb94a
		]
	},
	birch: {
		height: 9.6,
		spread: 2.06,
		depth: 2.77,
		forks: 5,
		wood: 0xcabda0,
		colors: [
			5794868,
			8161588,
			0x9ca23a,
			0xc4c657
		],
		autumn: [
			0xae5f28,
			0xcc951d,
			0xf0af23,
			0xffde64
		]
	},
	maple: {
		height: 8.1,
		spread: 3.17,
		depth: 2.26,
		forks: 6,
		wood: 6635566,
		colors: [
			7422243,
			9851939,
			0xd68324,
			0xedb63c
		],
		autumn: [
			9581352,
			0xc04a21,
			0xe85a1e,
			0xff9821
		]
	},
	olive: {
		height: 4.6,
		spread: 2.54,
		depth: 1.31,
		forks: 5,
		wood: 7758152,
		colors: [
			4542e3,
			7372113,
			9476439,
			0xb2b675
		]
	},
	jungle: {
		height: 12,
		spread: 5.13,
		depth: 2.12,
		forks: 8,
		wood: 5917489,
		colors: [
			1851445,
			2189638,
			4425805,
			0x9cbd3e
		]
	},
	cypress: {
		height: 8.6,
		spread: 1.05,
		depth: 3.53,
		forks: 4,
		wood: 5325100,
		colors: [
			2308392,
			2969908,
			4547125,
			6387259
		]
	}
};
function jt(e, t) {
	let n = Object.hasOwn(At, e) ? At[e] : void 0;
	if (!n) return;
	let r = t && n.autumn ? n.autumn : n.colors;
	return [
		r[0],
		r[1],
		r[2],
		r[3]
	];
}
function Mt(e, t, n, r, i, a, o, s, c) {
	let [l, u, f] = t;
	for (let p = 0; p < (s ? 4 : 3); p++) {
		let m = n + (p - 1.35) * .82, h = r * (.73 + .53 * d(a, p, 22)), g = o ? .31 : .54 + .54 * d(a, p, 5), _ = z(m, h * (o ? 1 : .75), u - h * g, l, f), v = z(m, h * .44, u + h * (.24 - .35 * g), l, f), y = o ? 3 : 2;
		for (let n of [-1, 1]) {
			let r = z(m + n * 1.571, h * .28, v[1] - h * (n < 0 ? .17 : .09), v[0], v[2]), a = (t, r, a) => {
				n < 0 && ([t, r] = [r, t]), L(e, t, r, a, i[y], c * (n < 0 ? 1.09 : 1.45)), L(e, r, t, a, i[y - 1], c * 1.35);
			};
			s ? (a(t, r, v), a(v, r, _)) : a(t, r, _);
		}
	}
}
function Nt(e, t, n, r, i, a, o, s = 1, c = !1, u = 0, f = !1) {
	let [p, m, h] = t, g = f ? 9 : o === 0 ? 6 : o === 1 ? 5 : 4, _ = e.nor.length, v = d(a, 44) * l, y = z(v, .19 * n, m + r, p, h), b = z(v + 2.73, .12 * n, m - r * .63, p, h), x = [], S = [], C = [];
	for (let e = 0; e < g; e++) {
		let t = v + e * l / g, i = d(a, e, 42), o = n * (.86 + i * .23);
		x.push(z(t, o, m + r * (.21 * d(e, a, 12) - .16 - u * i), p, h)), S.push(z(t + .14, o * (.61 + .17 * i), m + r * (.49 + .25 * d(a, e, 72)), p, h)), C.push(z(t - .09, .71 * o, m - r * (.39 + .15 * i + u), p, h));
	}
	for (let t = 0; t < g; t++) {
		let n = (t + 1) % g, r = x[t], o = x[n], l = s * (.87 + .26 * d(a, t, 38));
		if (c) {
			L(e, y, o, r, i[t % 2 ? 2 : 3], l), L(e, b, r, o, i[1], l);
			continue;
		}
		let u = S[t], p = S[n];
		L(e, y, p, u, i[3], l), L(e, u, p, r, i[2], l * 1.13), L(e, r, p, o, i[2], l * .83), f ? (L(e, r, o, C[t], i[1], l), L(e, C[t], o, C[n], i[1], l * .98), L(e, b, C[t], C[n], i[0], l * 1.28)) : L(e, b, r, o, i[1], l);
	}
	if (!o) for (let t = 0; t < (f ? 5 : 2); t++) {
		let o = (Math.floor(t * g / (f ? 5 : 2)) + Math.abs(Math.floor(a))) % g, c = v + o * l / g, d = t % 2 == 1, p = d && t === 1 ? S[o] : x[o];
		t < (f ? 3 : 2) && Nt(e, z(c, -n * .1, p[1] - .07 * r, p[0], p[2]), n * (d ? .34 : .29), r * .39, i, a + t + 61, 2, s, !f, u), f && !d && Ee(e, S[o], c + .18, Math.min(.88, n * .47), i[3], i[2], a + t), Mt(e, p, c, Math.min(.85, n * .43), i, a + t, d, f, s);
	}
	B(e, _);
}
function Pt(e, t, n, r, i) {
	let [a, o, s] = t;
	for (let t = 0; t < 2; t++) {
		let c = n + 1.24, l = Math.min(r * (.61 + .39 * d(t, i, 85)), o - 2.48);
		if (l < 1.2) continue;
		let u = z(c, .39 * t, o, a, s), f = z(c, .39 * t + .41, o, a, s), p = z(n + .39, .44, o - .59 * l, u[0], u[2]), m = z(c + .78, .216, p[1] - .19, p[0], p[2]), h = z(n + .57, .31, o - l, u[0], u[2]);
		L(e, u, f, p, 5273407), L(e, f, u, p, 3234114), L(e, p, f, m, 7639358), L(e, f, p, m, 4420932), L(e, p, m, h, 9810507), L(e, m, p, h, 5737797);
		let g = z(c - 1.61, .38, p[1] - .6, p[0], p[2]);
		L(e, p, g, m, 8563781), L(e, g, p, m, 5535556);
	}
}
function Ft(e, t, n, r, i, a) {
	let o = At[t], { wood: s } = o, c = t === "oak", l = t === "jungle", u = t === "birch", f = t === "cypress", p = r && o.autumn ? o.autumn : o.colors, m = o.height * (i % 2 ? 1.09 : .98), h = o.spread * (i % 2 ? .92 : 1.06), g = o.depth, _ = m - 1.36 * g, v = l ? .486 : c ? .406 : u ? .204 : .287, y = u ? .23 : l ? .19 : t === "maple" ? .11 : f ? .07 : 0, b = [
		0,
		-.26,
		0
	], x = 2.3 * i, S = z(x, c ? .31 : f ? .09 : .17, _ * (c ? .46 : .54)), C = z(x + 3.72, f ? .1 : .27, m - .81 * g);
	if (n) n === 1 ? (V(e, b, S, v * 1.22, v, s, 4), V(e, S, C, v, v * .42, s, 3)) : V(e, b, C, v * 1.16, v * .55, s, 3);
	else if (re(e, c ? 6439468 : s, f ? .19 : v, i, c ? 1.71 : l ? 2.35 : 1.03, l ? 6456374 : c || t === "broad" ? r ? 9602103 : 7831603 : 0), ne(e, b, S, v * 1.17, v, s, i, a), V(e, S, C, v * 1.02, v * .44, s, 6), u) for (let t = 0; t < 12; t++) {
		let n = .13 + d(t, i) * .8, r = b[1] + (S[1] - b[1]) * n, a = v * (1.296 - .28 * n), o = z(t * 2.4, a, r, S[0] * n, S[2] * n), s = z(t * 2.4 + .58, a, r + .123, S[0] * n, S[2] * n), c = z(t * 2.4 - .62, a, r - .058, S[0] * n, S[2] * n), l = z(t * 2.4, a, r + .094, S[0] * n, S[2] * n);
		L(e, o, l, s, 5259058), L(e, o, c, l, 5259058);
	}
	if (n === 2) {
		Nt(e, [
			C[0],
			m - g,
			C[2]
		], h * 1.05, g, p, i + 17, n);
		for (let t = 0; t < 2; t++) Nt(e, z(x + t * 2.72, .53 * h, m - (1.27 + t * .21) * g), h, g * .8, p, i + t, n, .86, !0, y);
		return;
	}
	let w = o.forks;
	for (let t = 0; t < w; t++) {
		let r = t * 2.4 + x + .32 * d(i, t, 59), o = h * (.51 + d(t, i, 6) * .31), m = z(r, o, _ + g * (t / w - .46) * 1.14), b = t / w * (u ? .62 : .52), T = [
			S[0] + b * (C[0] - S[0]),
			S[1] + b * (C[1] - S[1]),
			S[2] + b * (C[2] - S[2])
		], E = (d(i, t, 31) - .45) * (c ? 1.06 : .77), D = z(r + E, o * (c ? .69 : u ? .42 : .61), T[1] + (m[1] - T[1]) * (c ? .42 : u ? .71 : .54));
		if (n) f || V(e, T, m, v * .62, v * .16, s, 3);
		else {
			let n = v * (.78 - .22 * b);
			if (a) {
				let t = z(r + E * 1.22, o * .31, T[1] + (D[1] - T[1]) * .69);
				V(e, T, t, n, n * .84, s, 6), V(e, t, D, n * .86, n * .63, s, 6);
			} else V(e, T, D, n, n * .63, s, 4);
			V(e, D, m, n * .66, v * .16, s, a ? 5 : 4);
			for (let c = 0; c < (a ? 2 : 1); c++) {
				let l = c ? 1 : -1, u = z(r + l * .39, o * .91, m[1] - .31 * g), f = z(r + l * .48, o * (.93 + .26 * d(t, c, i)), m[1]);
				if (V(e, D, u, n * .41, n * .22, s, 4), V(e, u, f, n * .24, .024, s, 3), a && !c) {
					let a = z(r - .63, o * 1.19, m[1] - .17 * g);
					V(e, u, a, n * .14, .009, s, 3), Mt(e, a, r, .31, p, i + t, !1, !1, .84);
				}
			}
			l && Pt(e, m, r, 5.3, i + t);
		}
		Nt(e, m, h * (.39 + d(i, t, 36) * .17) * (n ? f ? 1.48 : 1.11 : 1), g * (.38 + d(i, t, 12) * .2), p, i + t, n ? 2 : 0, .81 + .27 * t / w, n === 1 && t === w - 1, y, a);
	}
	Nt(e, C, h * .61, g * .81, p, i + 17, n ? 2 : 0, 1.05, !1, 0, a);
}
function It(e, t, n) {
	let r = n % 3 ? 5718327 : 4207925, i = n * 1.77, a = n % 2 ? 6.9 : 5.5, o = z(i, .19, a * .52), s = z(i + 2.8, .5, a);
	t ? V(e, [
		0,
		-.14,
		0
	], o, .27, .186, r, 4) : (re(e, r, .24, n), ne(e, [
		0,
		-.14,
		0
	], o, .27, .186, r, n)), V(e, o, s, .183, .045, r, t ? 3 : 5, t ? void 0 : 0xb77d52);
	for (let c of t === 2 ? [
		0,
		3,
		6
	] : t === 1 ? [
		0,
		1,
		3,
		5,
		6
	] : [
		0,
		1,
		2,
		3,
		4,
		5,
		6
	]) {
		let l = i + c * 2.4, u = a * (.31 + .074 * c), f = Math.max(0, (u - o[1]) / (a - o[1])), p = Math.min(1, u / o[1]) - f, m = [
			o[0] * p + s[0] * f,
			u,
			o[2] * p + s[2] * f
		], h = .85 + .51 * d(c, n, 7), g = .64 * (d(n, c, 17) - .5), _ = z(l, h, u + .35 + .62 * d(c, n, 51)), v = z(l + g, h * 1.37, u + 1.41 + .81 * d(c, n, 52));
		t === 2 ? V(e, m, v, .113, .026, r, 3) : (V(e, m, _, .115, .069, r, 4), V(e, _, v, .073, .016, r, 3), t || (V(e, _, z(l - .48, h * 1.87, u + 1.24 + g), .057, .014, r, 3), V(e, v, z(l + g * 1.7, h * 1.51, v[1] + .41), .026, 0, r, 3)));
	}
}
function Lt(e, t, n) {
	let r = n % 2 ? 7.6 : 6.46, i = [
		.87,
		r,
		0
	], a = [
		.29,
		r * .52,
		0
	], o = 9201480;
	if (V(e, [
		0,
		-.2,
		0
	], a, .258, .183, o, t ? 3 : 7), V(e, a, i, .183, .135, o, t ? 3 : 7), !t) for (let t = 0; t < 6; t++) {
		let n = 1 - (1 - (t + .49) / 6.4) ** 1.46, i = n * r, a = n < .52 ? .29 * n / .52 : .29 + .58 * (n - .52) / .48, o = n < .52 ? .258 - .075 * n / .52 : .183 - .048 * (n - .52) / .48;
		V(e, [
			a,
			i,
			0
		], [
			a + .012,
			i + .133,
			0
		], o + .054, o - .018, t % 2 ? 6898728 : 0xb48453, 6);
	}
	t || re(e, o, .214, n, .64);
	let s = e.nor.length;
	for (let a = 0; a < [
		13,
		9,
		6
	][t]; a++) {
		let o = a * 2.4 + n, s = 2.29 + d(n, a, 2) * .91, c = .58 + d(n, a, 3) * 1.07, l = 4.36 + d(a, n, 22) * 1.55, u = (e, t = 0) => {
			let n = z(o + .21 * e * e, s * e, r + c * (4 * e - l * e * e), i[0]);
			return z(o + 1.57, t, n[1] - Math.abs(t) * .74, n[0], n[2]);
		}, f = t ? 2 : 7;
		for (let r = 0; r < f; r++) {
			let i = r / f, o = (r + 1) / f;
			for (let s of [-1, 1]) {
				let c = (1 - .72 * i) * (.37 + .23 * d(a, r, n)), l = u(i + (t ? .03 : .15), s * c), f = u(o + .047, s * c * .52), p = a % 3 ? s > 0 ? 4555602 : 8627508 : s > 0 ? 2651219 : 5548362;
				L(e, u(i), u(o), l, p), L(e, u(o), u(i), l, p, .77), t < 2 && (L(e, u(o), f, l, p), L(e, u(o), l, f, p, .77));
			}
		}
	}
	if (B(e, s), !t) for (let t = 0; t < 3; t++) {
		let a = z(n + l * t / 3, .48, r - .34, i[0]);
		V(e, i, a, .083, .045, 9724980, 3);
		for (let t = 0; t < 4; t++) V(e, a, z(t * 2.4, .155, a[1] - .28 - .047 * t, a[0], a[2]), .059, .14, t % 2 ? 0xa76228 : 0xc88737, 4, 8144936);
	}
}
function Rt(e, t, n) {
	let r = t === 0 ? 7 : t === 1 ? 4 : 3;
	if (t) V(e, [
		0,
		-.2,
		0
	], [
		0,
		2.8,
		0
	], .274, .211, 6455378, r, 8557646);
	else {
		let t = (e, t, n) => z(e * l / 14, t * (e % 2 ? .84 : 1), n);
		for (let n = 0; n < 14; n++) {
			let r = t(n, .28, -.2), i = t(n + 1, .28, -.2), a = t(n, .228, 2.64), o = t(n + 1, .228, 2.64), s = n % 2 ? 7378006 : 5207881;
			L(e, r, a, o, s), L(e, r, o, i, s), L(e, a, [
				0,
				2.8,
				0
			], o, 0x9eaa58);
		}
	}
	for (let i of [-1, 1]) {
		let a = 1.34 + i * (.19 + .21 * d(n, 9)), o = .17 * i * (n % 2 ? 1 : -1), s = [
			i * .53,
			a + .79,
			o
		];
		if (V(e, [
			0,
			a - .29,
			0
		], [
			i * .5,
			a,
			o
		], .15, .14, 5600069, r), V(e, [
			i * .5,
			a - .12,
			o
		], s, .141, .111, 6916941, r, 0xd75932), t) continue;
		let c = (e) => z(e * l / 7, .155, a + .91 + .033 * Math.sin(e * 2.4), s[0], o);
		for (let t = 0; t < 7; t++) {
			let n = c(t), r = c((t + 1) % 7), i = z((t + .5) * l / 7, .218, a + .99, s[0], o);
			L(e, s, n, r, 0xbd3750), L(e, n, i, r, 0xfb6650), L(e, r, i, n, 0xe34141), L(e, [
				s[0],
				a + .93,
				o
			], r, n, 0xffb24b);
		}
	}
}
function zt(e, t, n = !1, r = 0, i = "close", a = !1) {
	let o = new kt();
	if (e === "crownpine") return Te(t === 0 && i === "hero" ? 0 : t + 1, { seed: r });
	switch (E(o, e, r), e) {
		case "elderFig":
			Re(o, t, r, n, i);
			break;
		case "wisteria":
			Ue(o, t, r, n, i);
			break;
		case "pine":
		case "snowpine":
		case "fir":
		case "cedar":
		case "larch":
			Me(o, e, t, r, n, i);
			break;
		case "dead":
			It(o, t, r);
			break;
		case "palm":
			Lt(o, t, r);
			break;
		case "cactus":
			Rt(o, t, r);
			break;
		default: Ft(o, e, t, n, r, i === "hero" && t === 0);
	}
	a || k(o);
	let s = o.build();
	return a && k(o, s), s;
}
// src/world/TreeLevels.ts
var Bt = globalThis.Float16Array;
function Vt(e, t, n) {
	if (e === "dead" || e === "cactus") return t;
	let { min: r, max: a } = t.boundingBox, o = a.y, s = [
		"pine",
		"fir",
		"cedar",
		"snowpine",
		"larch",
		"cypress"
	].includes(e), c = e === "palm", l = c ? .7 : s ? .2 : .42, { position: u, color: d } = t.attributes, f = new i(0, 0, 0), p = new i(), m = 0;
	for (let e = 0; e < u.count; e++) u.getY(e) > o * l && (f.add(p.fromBufferAttribute(d, e)), m++);
	let h = f.multiplyScalar(1 / Math.max(1, m)).getHex(), g = new kt(), _ = (a.x + r.x) * .5, v = (a.z + r.z) * .5, y = [
		_,
		o * l,
		v
	], b = [
		_ + .07,
		o,
		v
	];
	E(g, e, n), V(g, [
		0,
		r.y,
		0
	], [
		_,
		o * (l + .15),
		v
	], o * .041, o * .021, 6505266, 3);
	let x = (e, t) => {
		let i = e * Math.PI / 3 + n * .57 + (t ? .24 : 0), l = t ? s ? .46 : .74 : 1, u = t ? s ? .72 : c ? .94 : .86 : s ? .32 : c ? .8 : .6;
		return [
			_ + Math.cos(i) * (a.x - r.x) * .5 * l,
			o * (u + .036 * Math.sin(i * 2)),
			v + Math.sin(i) * (a.z - r.z) * .5 * l
		];
	};
	for (let e = 0; e < 6; e++) {
		let t = x(e, !1), n = x(e + 1, !1), r = x(e, !0), i = x(e + 1, !0);
		L(g, y, t, n, h, .58), L(g, t, r, n, h, .87), L(g, n, r, i, h, 1.03), L(g, r, b, i, h, 1.32);
	}
	let S = g.build();
	return k(g, S), S;
}
function Ht(e, n, r) {
	let { position: i, color: a } = e.attributes, o = e.boundingBox.max.y, s = new Uint8Array(i.count * 2), c = n === "birch" ? 1 : n === "elderFig" ? .55 : .78;
	for (let e = 0; e < i.count; e += 3) {
		let t = r < 2 && Math.hypot(i.getX(e) - i.getX(e + 1), i.getY(e) - i.getY(e + 1), i.getZ(e) - i.getZ(e + 1)) < .42;
		for (let n = e; n < e + 3; n++) {
			let e = i.getY(n), l = Math.max(0, (e / o - .18) / .82);
			s[n * 2] = r >= 3 ? 0 : Math.round(255 * c * l * l * (3 - 2 * l)), t && l > .24 && (a.getY(n) > a.getX(n) || a.getX(n) > .44) && (s[n * 2 + 1] = r ? 105 : 255);
		}
	}
	e.setAttribute("treeMotion", new t(s, 2, !0));
	let l = e.attributes.normal.array, u = new Int8Array(l.length);
	for (let e = 0; e < l.length; e++) u[e] = Math.round(l[e] * 127);
	return e.setAttribute("normal", new t(u, 3, !0)), A(e), Bt && e.setAttribute("color", new t(new Bt(a.array), 3)), e;
}
function Ut(e, t, n) {
	let r = zt(e, 1, t, n, "close", !0), i = zt(e, 2, t, n, "close", !0), a = Vt(e, i, n);
	return Ht(r, e, 2), Ht(i, e, 3), a !== i && Ht(a, e, 4), [
		r,
		i,
		a
	];
}
function Wt(e, t, n, r = !1) {
	if (e === "crownpine") {
		let e = Te(1, { seed: n });
		return [
			r ? e : Te(0, { seed: n }),
			e,
			...[
				2,
				3,
				4
			].map((e) => Te(e, { seed: n }))
		];
	}
	let i = zt(e, 0, t, n, "close", !0), a = zt(e, 2, t, n, "close", !0);
	return [
		r || [
			"cactus",
			"dead",
			"palm"
		].includes(e) ? i : zt(e, 0, t, n, "hero", !0),
		i,
		zt(e, 1, t, n, "close", !0),
		a,
		Vt(e, a, n)
	].map((t, n) => t.hasAttribute("treeMotion") ? t : Ht(t, e, r && n === 0 ? 1 : n));
}
// src/world/IronwoodOak.ts
var { sin: q, cos: J } = Math, Gt = [
	[
		3,
		-1.94,
		3.88,
		.34,
		-3.78,
		4.68,
		.85,
		1.59
	],
	[
		4,
		1.77,
		4.88,
		-.45,
		3.52,
		6.08,
		-1.08,
		1.77
	],
	[
		4,
		-.51,
		4.32,
		-2.2,
		-1.25,
		5.86,
		-3.48,
		1.92
	],
	[
		5,
		-1.78,
		5.45,
		.52,
		-3.06,
		6.71,
		.14,
		1.91
	],
	[
		5,
		.86,
		5.66,
		1.66,
		2.37,
		5.39,
		2.61,
		1.6
	],
	[
		6,
		1.22,
		6.17,
		-1.69,
		1.84,
		7.36,
		-2.47,
		1.83
	],
	[
		6,
		-1.32,
		6.48,
		1.76,
		-1.43,
		6.99,
		3.06,
		1.54
	],
	[
		7,
		1.82,
		7.09,
		.32,
		2.22,
		7.89,
		1.12,
		1.76
	],
	[
		7,
		-.77,
		7.37,
		-.31,
		-1.64,
		8.02,
		-.43,
		1.67
	],
	[
		8,
		.79,
		8.09,
		-.49,
		.36,
		8.86,
		-.5,
		1.61
	]
];
function Kt(e, t) {
	let n = new be(), r = 9.8 * nt[e][0], i = Math.max(0, tt.indexOf(e)) * 2;
	for (let e = 0; e < 2; e++) {
		let a = (i + e) % 4 + (t ? 4 : 0), o = Math.floor(i / 4), s = [];
		for (let [t, i] of [
			[-.015, .37],
			[.29, .38],
			[.39, .99],
			[.87, .99],
			[1.02, .65]
		]) {
			let c = [-i, i].map((i) => n.vertex(e ? [
				0,
				r * t,
				-r * i
			] : [
				r * i,
				r * t,
				0
			], 0xffffff, 1, (a + .5 + i / 2.04) / 8, 1 - (o + .5 - (t - .5) / 2.04) / 4));
			s.length && n.join(s, c, !1), s = c;
		}
	}
	return n.build();
}
function qt(e, t = 66, n = !1, i = "mature") {
	if (e >= 3) return Kt(i, n);
	let o = new be(), s = (e) => d(e, t, 821), [c, u, , f, p, m] = nt[i], h = i === "young", g = i === "elder" || i === "hero", _ = h ? .54 : g ? 1.29 : i === "slender" ? .69 : i === "broad" ? 1.11 : 1, v = (e, t, n) => new a(e, t, n);
	function y(t, n, r, i, a, s, c = 0) {
		return o.vertex([
			t.x,
			t.y,
			t.z
		], a, s, (n % 2 + .025 + .95 * r) / 2, (n < 2) * .5 + .0125 + .475 * i, e < 2 ? Math.max(0, t.y / 10 - .23) ** 2 * .67 : 0, e < 2 ? c : 0);
	}
	let b = h ? 5 : g ? 9 : 7;
	function x(n, i, a) {
		let s = new r(n), c = (n.length - 1) * (n.length > 8 && e < 3 ? [
			4,
			3,
			2
		][e] : e === 0 && a >= 6 ? 2 : 1), u = v(0, 0, 1), d = [];
		for (let e = 0; e <= c; e++) {
			let r = e / c, f = s.getTangent(r), p = s.getPoint(r);
			Math.abs(f.dot(u)) > .98 && (u = v(1, 0, 0));
			let m = f.clone().cross(u).normalize();
			u = m.clone().cross(f).normalize();
			let h = r * (n.length - 1), g = Math.min(n.length - 2, Math.floor(h)), x = i[g] + (i[g + 1] - i[g]) * (h - g), S = n.length > 8 && p.y < 1.35, C = [];
			for (let e = 0; e <= a; e++) {
				let i = e * l / a + r * 1.42, o = q(5 * i - 5 * r) + .36 * J(i * 3 + 2 * r), s = x * (1 + .105 * o + .045 * q(2 * i)), c = p.clone().addScaledVector(u, s * J(i)).addScaledVector(m, s * q(i));
				if (n.length > 8 && p.y < 2.12) {
					let n = Math.max(0, Math.min(1, (2.12 - p.y) / 2.5)), r = e * l / a, i = r + .39 * n + .052 * q(3 * r), o = (.5 + .5 * J(b * r)) ** 1.35, u = s + _ * (1.66 + .57 * q(3 * r + t)) * Math.min(1, (n / .82) ** 2.25) * o, d = Math.min(1, n * 3.4);
					c.lerp(v(p.x + u * q(i), p.y + .125 * n * o, p.z + u * J(i)), d);
				}
				C.push(y(c, S ? 3 : 2, e / a, S ? .32 + r * 2.8 : r, 0xb46c40, (.89 + .29 * o - .12 * J(i)) * (S ? .77 : 1)));
			}
			e && (n.length > 8 && !S && s.getPoint((e - 1) / c).y < 1.35 && (d = d.map((t, n) => o.vertex([
				o.p[3 * t],
				o.p[3 * t + 1],
				o.p[3 * t + 2]
			], 0xb46c40, .77, (.025 + .95 * n / a) * .5, .0125 + .475 * (e - 1) / c, o.motion[2 * t], 0))), o.join(d, C, !1)), d = C;
		}
		o.cap(d.slice(0, -1));
	}
	let S = [
		v(0, -.38, 0),
		v(-.25, .64, .05),
		v(.12, 1.83, .19),
		v(.51, 2.98, -.07),
		v(.33, 3.92, -.19),
		v(-.32, 4.96, .13),
		v(-.37, 5.89, .31),
		v(.23, 6.73, .12),
		v(.38, 7.63, -.17),
		v(.23, 8.85, -.44)
	];
	S.forEach((e, t) => {
		e.x *= m, e.z += q(t * 1.11) * .32 * (s(22) - .5);
	}), x(S, [
		1.26,
		.99,
		.77,
		.81,
		.72,
		.63,
		.54,
		.44,
		.29,
		.08
	].map((e) => e * _), [
		b * 7,
		b * 4,
		b * 2,
		9,
		7
	][e]);
	let C = o.index.length, w = [];
	Gt.forEach(([t, n, r, a, o, c, l, u], d) => {
		if (h && [
			0,
			2,
			6
		].includes(d) || i === "slender" && d === 4) return;
		let f = S[t], m = (s(56 + d) - .5) * .31, y = (s(120 + d) - .5) * .68 + p * (9 - d), b = i === "windswept" ? .48 * c : 0, C = v(o * J(m) - l * q(m) + b * .36, c + y, l * J(m) + o * q(m)), T = v(n + b * .19, r + y * .52, a), E = f.clone().lerp(T, .43);
		E.y += d === 0 ? .37 : d % 2 ? .34 : .09, E.z += d % 2 ? .35 : -.3;
		let D = T.clone().lerp(C, .56);
		D.y -= d === 0 ? .54 : .23, D.z += d % 2 ? -.22 : .24;
		let O = _ * (.47 - .024 * d), k = Math.atan2(C.z - T.z, C.x - T.x);
		x(e === 2 ? [
			f,
			T,
			C
		] : [
			f,
			E,
			T,
			D,
			C
		], (e === 2 ? [
			1.13,
			.61,
			.15
		] : [
			1.22,
			.92,
			.62,
			.51,
			.13
		]).map((e) => e * O), [
			8,
			6,
			4,
			3,
			3
		][e]);
		let A = u * (i === "dense" ? 1.18 : g ? 1.05 : 1);
		w.push({
			p: C,
			r: A,
			a: k,
			id: d
		});
		let j = k + (d % 2 ? -1 : 1) * 1.34, M = T.clone().add(v(J(j) * 1.16, 1.07 + s(d + 170) * .78, q(j) * 1.16));
		if (d === 4 && M.set(3.51, 4.82, 1.62), e < 3) {
			let t = T.clone().lerp(M, .47);
			if (t.y += .22, x([
				T,
				t,
				M
			], [
				O * .67,
				O * .44,
				.04
			], e ? 4 : 6), !e) {
				let e = D.clone().lerp(C, .79).add(v(-q(j) * .49, .53, J(j) * .49));
				x([
					D,
					D.clone().lerp(e, .62).add(v(.07, .14, 0)),
					e
				], [
					O * .42,
					.087,
					.022
				], 4);
			}
		}
		(e < 2 || d % 2 == 0) && w.push({
			p: M,
			r: A * .74,
			a: j,
			id: d + 13
		});
	});
	let T = o.index.length, E = n ? [
		8793634,
		0xe76924,
		0xffb525,
		0xffdb53
	] : [
		1657910,
		2520131,
		6726707,
		0xb6cd37
	];
	for (let { p: t, r: n, a: r, id: i } of w) {
		let a = [
			14,
			10,
			8,
			7,
			6
		][e], c = n * (e === 2 ? 1.1 : 1), u = i === 17 ? .51 : .73 + .48 * s(202 + i), d = (e, n, r) => t.clone().add(v(J(e) * c * n, r * c, q(e) * c * n * .91)), f = y(d(r, .13, .66), 0, .5, .96, E[3], u), p = y(d(r, .08, -.49), 0, .5, .07, E[0], .76), m = (e, t, n) => Array.from({ length: a + 1 }, (s, c) => {
			let f = r + c * l / a, p = .094 * q(3 * f + i) + .065 * J(5 * f - i), m = y(d(f, e * (1 + p), t + .18 * q(f + r) + p * 1.29), 0, c / a, n === 2 ? .68 : .19, E[n], u * (1 + .18 * q(f + i)));
			return o.leafNormals.push(m, J(f), n === 2 ? .94 : -.27, q(f)), m;
		}), h = m(.68, .41, 2), g = m(.87, -.14, 1);
		o.join(h, g, !1);
		for (let e = 0; e < a; e++) o.index.push(f, h[e + 1], h[e], p, g[e], g[e + 1]);
	}
	let D = o.index.length;
	for (let { p: t, r: n, a: r, id: i } of w) {
		let a = (i < 12 ? [
			15,
			10,
			7,
			5,
			4
		] : [
			8,
			4,
			3,
			2,
			0
		])[e];
		for (let c = 0; c < a; c++) {
			let u = r + l * c / a + .16 * s(i * 30 + c), d = e < 2 && c % 4 == 1, f = c % 3 == 0 && !d, p = v(J(u), 0, q(u)), m = v(-q(u), 0, J(u)), h = .26 * q(u * 3 + i), g = d ? .08 : f ? .44 : .38, _ = t.clone().addScaledVector(p, n * g);
			_.y += n * ((d ? .69 : f ? .28 : .53) + .16 * q(u + r));
			let b = n * (e ? .54 : .39), x = n * (d ? .83 : .79), S = [];
			for (let t of e >= 2 ? [0, 1] : [
				0,
				.45,
				1
			]) {
				let r = (e ? [-1, 1] : [
					-1,
					0,
					1
				]).map((e) => {
					let r = _.clone().addScaledVector(p, x * t).addScaledVector(m, e * b * (.63 + .37 * t));
					r.y += n * (h * e * .53 - .12 * Math.abs(e) - (.63 + .31 * s(c + i)) * t * t);
					let a = y(r, 1, .5 + .49 * e, 1 - t, E[t === 0 ? 1 : d ? 3 : f ? 1 : 2], (.68 + .57 * s(313 + i + c)) * (t === 0 ? .8 : 1.12), t * .44);
					return o.leafNormals.push(a, J(u + e * .46), 1.23 - t, q(u + e * .46)), a;
				});
				S.length && o.join(S, r, !1), S = r;
			}
		}
	}
	return Jt(o, C, T, D, u, c, f);
}
function Jt(e, n, r, i, a, o, s) {
	let c = e.build();
	c.userData.stages = {
		stem: n,
		skeleton: r,
		mass: i
	};
	let l = c.attributes.position;
	for (let e = 0; e < l.count; e++) l.setX(e, l.getX(e) + s * Math.max(0, l.getY(e) - .5));
	c.scale(a, 9.8 * o / c.boundingBox.max.y, a);
	for (let e of [
		"normal",
		"color",
		"treeMotion"
	]) {
		let n = c.attributes[e], r = e === "normal", i = r ? new Int8Array(n.array.length) : new Uint8Array(n.array.length);
		for (let e = 0; e < i.length; e++) i[e] = Math.round((r ? 127 : 255) * Math.max(r ? -1 : 0, Math.min(1, n.array[e])));
		c.setAttribute(e, new t(i, n.itemSize, !0));
	}
	return c;
}
// src/world/OakSpray.ts
var { sin: Yt, cos: Xt } = Math, Zt = [
	1071427,
	3374917,
	8236856,
	0xd4dc43
], Qt = [
	9713450,
	0xd36925,
	0xef9627,
	0xffc437
];
function Y(e, t, n, r, i, a, o, s = 0) {
	return e.vertex([
		t.x,
		t.y,
		t.z
	], a, o, (n % 4 + .025 + .95 * r) / 4, 1 - (Math.floor(n / 4) + .025 + .95 * i) / 4, Math.max(0, t.y / 10 - .23) ** 2 * .67, s);
}
function $t(e, t, n, r, i, o, s = 1, c = !1, u = 0) {
	let f = c ? Qt : Zt, p = (e) => d(o, e, 725), m = (e, t, n) => new a(Xt(e) * t, n, Yt(e) * t).multiplyScalar(r);
	function h(n, r, i, a, o, c, l, d, p = !1) {
		let h = l >= 10, g = (t === "master" || t === "shell") && u === 0 && h ? [
			[.06, .4],
			[.48, .98],
			[.8, .92],
			[.99, .33]
		] : t === "rectangle" ? [
			[0, 1],
			[.53, 1],
			[1, 1]
		] : u >= 2 ? [
			[.085, .56],
			[.61, 1],
			[.98, .7]
		] : u === 1 ? [
			[.09, .5],
			[.58, 1],
			[.97, .69]
		] : h ? [
			[.05, .29],
			[.36, .79],
			[.61, 1],
			[.81, .92],
			[.99, .34]
		] : [
			[.02, .42],
			[.28, .99],
			[.69, .99],
			[.97, .18]
		], _ = [];
		for (let [v, y] of g) {
			let g = Yt(v * Math.PI), b = n.clone().add(m(r, i * v, i * (o * v + (t === "master" || t === "shell" ? .266 : .165) * g))), x = (u || (t === "master" || t === "shell") && h ? [-1, 1] : [
				-1,
				0,
				1
			]).map((t) => {
				let n = Y(e, b.clone().add(m(r + Math.PI / 2, t * a * y, a * y * (t * c - .26 * Math.abs(t)))), l, .5 + .5 * t * y, v, f[v < .25 ? 0 : d], s * (.81 + .34 * v), .48 * v);
				return e.leafNormals.push(n, Xt(r + t * .57) * .86, .98 + o - .49 * v + c * t, Yt(r + t * .57) * .86), n;
			});
			_.length && (p ? e.join(x, _, !1) : e.join(_, x, !1)), _ = x;
		}
	}
	function g(t) {
		let r = [];
		for (let i = 0; i < 4; i++) {
			let a = i / 3, o = n.clone().add(m(t, .68 * a, .24 * Yt(a * 2.7) - .14)), s = Array.from({ length: 4 }, (n, r) => {
				let i = r * l / 4, s = .036 - .029 * a;
				return Y(e, o.clone().add(m(t + Math.PI / 2, s * Xt(i), s * Yt(i))), 14, r / 4, a, 0xffffff, .8);
			});
			i && e.join(r, s), r = s;
		}
	}
	if (t === "shell") {
		let e = o % 8, t = e === 0, r = u === 2 ? t ? 5 : 3 : t ? 6 : u === 0 ? 4 : 3;
		for (let a = 0; a < r; a++) {
			let s = a === r - 1 || e === 5 && a % 2 == 1, c = i + (t ? a * 2.4 : (a - (r - 1) * .5) * 1.18) + .28 * (p(a) - .5), l = s ? .39 : a === 0 ? -.94 : -.68 + .42 * p(a + 8);
			h(n.clone().add(m(c, s ? -.31 : -.17, s ? -.43 : e === 5 ? -.04 : .18)), c, 1.15 + .16 * p(a + 31), .75 + .14 * p(a + 61), l, .38 * Yt(a + o), 10 + (a + o) % 4, s || e === 5 || a === 0 ? 1 : a % 2 + 2, s);
		}
		if (!u && e !== 5) for (let e = 0; e < 3; e++) {
			let t = i + 1.86 * e;
			h(n.clone().add(m(t, .28, .15)), t + .19, .57, .25, .21 - .28 * e, .31 * Yt(o + e), (o + e) % 10, e === 1 ? 3 : 2);
		}
	} else {
		if (t === "A" || t === "C") for (let e of [
			i - 1.71,
			i + .18,
			i + 2.13
		]) {
			g(e);
			for (let r = 0; r < (t === "A" ? 7 : 3); r++) {
				let t = r + Math.round(e * 61), i = .12 + .54 * p(t);
				h(n.clone().add(m(e, i, .24 * Yt(i * 4) - .14)), e + (r % 2 ? 1 : -1) * (.18 + .93 * p(t + 41)), .51 + .31 * p(t + 7), .27, -.54 + .83 * p(t + 22), p(t + 15) - .5, Math.floor(p(t + 11) * 10), r % 3 + 1);
			}
		}
		if (t === "C" || t === "core") {
			let t = Y(e, n.clone().add(m(i, .08, .24)), 10, .5, .45, f[1], .8), r = Y(e, n.clone().add(m(i, 0, -.24)), 10, .5, .64, f[0], .84), a = Array.from({ length: 7 }, (t, r) => Y(e, n.clone().add(m(i + r * l / 7, .54 + .13 * p(r), .14 * p(10 + r) - .07)), 10, .5 + .14 * Xt(r), .56 + .11 * Yt(r), f[1], .82));
			a.forEach((n, i) => e.index.push(t, a[(i + 1) % 7], n, r, n, a[(i + 1) % 7]));
		}
		if (t === "D") for (let e = 0; e < 21; e++) {
			let t = i + e * 2.4, r = e % 3 == 0;
			h(n.clone().add(m(t, .19 * p(e), r ? -.14 : .14)), t, .82 + .29 * p(e + 19), .36, r ? -.4 : .45 * p(e + 8) - .2, .73 * Yt(e), e % 10, r ? 1 : e % 2 + 2);
		}
		else if (t !== "A") {
			if (t === "master" && !u) for (let e = 0; e < 3; e++) {
				let t = i + 1.91 * e;
				h(n.clone().add(m(t, .27, .105)), t + .19, .55, .241, .26 - .28 * e, .31 * Yt(o + e), (o + e) % 10, e === 1 ? 3 : 2);
			}
			let e = t === "master" ? [
				6,
				5,
				5
			][u] : t === "B" || t === "rectangle" ? 6 : t === "C" || u === 0 ? 5 : u === 1 ? 4 : 3;
			for (let r = 0; r < e; r++) {
				let e = i + r * 2.4 + .45 * p(r), a = r % 3 == 0;
				t === "master" ? h(n.clone().add(m(e, -.065, a ? .02 : .184)), e, .94 + .28 * p(r + 31), .68 + .17 * p(r + 61), a ? -.79 : -.66 + .56 * p(r + 8), .56 * Yt(r + o), 10 + (r + o) % 4, a ? 1 : r % 2 + 2) : h(n.clone().add(m(e, .035, a ? .01 : .24)), e, .86 + .32 * p(r + 31), .54 + .14 * p(r + 61), a ? -.48 : -.38 + .46 * p(r + 8), .59 * Yt(r + o), 10 + (r + o) % 4, a ? 1 : r % 2 + 2);
			}
		}
	}
}
// src/world/OakCrown.ts
var { sin: en, cos: tn } = Math, nn = [
	1195830,
	1461303,
	2450742,
	4358961,
	6661682,
	9750578,
	0xbedd39,
	0xe1e957
], rn = [
	7549482,
	8861738,
	0xa94327,
	0xc35621,
	0xdb792b,
	0xf49b26,
	0xffbc36,
	0xffdf75
];
function an(e, t, n, r, i, o, s = {}) {
	let c = n === "B", u = n === "C", f = o ? rn : nn, p = t.filter(({ id: e }) => e < 10 || [
		10,
		11,
		12,
		15,
		16,
		17
	].includes(e) || !u && [14, 18].includes(e)).map(({ p: e, a: t, id: n, r }) => {
		let i = e.clone(), o = r * (u ? 1.206 : c ? 1.218 : 1.266) * (n === 9 ? .94 : n >= 10 ? .92 : 1);
		return (n === 0 || n === 4) && (i.y -= c ? .51 : .49), (n === 2 || n === 6) && (i.y -= .34), (n === 3 || n === 7) && (i.y -= .21), n === 0 && (i.y += c ? .32 : .16), c && n === 3 && i.add(new a(-.25, .29, .11)), c && n === 6 && i.add(new a(.24, -.15, .21)), n === 9 && (i.x += c ? .31 : .06), n === 4 && (i.y -= .06), n === 11 && i.add(new a(.27, -.42, .35)), n === 14 && i.add(new a(.36, .31, .15)), n === 7 && (i.x -= c ? -.12 : .24), n === 9 && (i.y -= .12), {
			center: i,
			a: t,
			id: n,
			size: o
		};
	});
	for (let t of p) {
		let { center: o, a: m, id: h, size: g } = t, _ = (e) => d(e + h * 231, i, 4554), v = h < 10, y = (n === "A" ? 1.09 : c ? .98 : .99) * (.91 + .21 * _(10)), b = r ? v ? 12 : 8 : v ? u ? 16 : 20 : 12, x = (.85 + .19 * _(22)) * (c ? 1.02 - .058 * o.x : 1), S = (e) => .124 * en(3 * e + h) + .085 * tn(5 * e - m) + .07 * en(e * 2 + m);
		function C(e, t, n) {
			let r = S(e);
			return o.clone().add(new a(tn(e) * t * (1 + r), y * n + t * (.16 * en(e - m) + r * .79), en(e) * t * (.89 + r)).multiplyScalar(g));
		}
		let w = (e) => !s.allFaces && p.some((n) => {
			if (n === t) return !1;
			let r = e.x - n.center.x, i = e.z - n.center.z, a = (e.y - n.center.y - .08 * n.size) * 1.65;
			return r * r + a * a + i * i < n.size * n.size * .595;
		}), T = r ? [
			[
				.035,
				.76,
				.02,
				6
			],
			[
				.67,
				.47,
				.49,
				4
			],
			[
				1.03,
				-.38,
				.96,
				2
			]
		] : [
			[
				.025,
				.76,
				.02,
				6
			],
			[
				.42,
				.65,
				.29,
				5
			],
			[
				.76,
				.39,
				.56,
				4
			],
			[
				.916,
				.04,
				.69,
				3
			],
			[
				1.025,
				-.415,
				.97,
				2
			]
		], E = T.map(([e, t], n) => Array.from({ length: b }, (r, i) => {
			let a = m + i * l / b, o = n === T.length - 1;
			return C(a, e * (o ? 1 + .044 * en(7 * a + h) : 1), t + (o ? .073 * tn(9 * a + h) : 0));
		})), D = Y(e, C(m, 0, .76), 10, .5, .06, f[6], x), O = Array.from({ length: b }, (e, t) => {
			let n = m + l * t / b;
			return C(n, .77, -.29 + .09 * en(4 * n));
		}), k = b / 4;
		for (let t = 0; t < k; t++) {
			let n = 10 + (h + t) % 4, r = Y(e, C(m, 0, -.4), n, .5, .18, f[0], 1.13), i = Array.from({ length: 5 }, (r, i) => {
				let a = (t * 4 + i) % b, o = m + l * a / b, s = Y(e, O[a], n, i / 4, .51, f[2], .97);
				return e.leafNormals.push(s, tn(o), -.36, en(o)), s;
			}), a = T.map(([r, , i, a], o) => Array.from({ length: 5 }, (s, u) => {
				let d = (t * 4 + u) % b, p = m + l * d / b, g = o === T.length - 1, _ = a + +(en(p + h) > .69 && a > 2) - (c && h === 4 && a > 2 ? 1 : 0), v = Y(e, E[o][d], n, u / 4, i, f[_], x * (1 + .08 * en(3 * p - h)), g ? .25 : .055);
				return e.leafNormals.push(v, tn(p) * r, 1.11 - r * 1.31, en(p) * r), v;
			}));
			for (let n = 0; n < 4; n++) {
				let o = (4 * t + n) % b, s = (o + 1) % b, c = a[a.length - 2];
				e.index.push(D, a[0][n + 1], a[0][n]);
				for (let t = 1; t < a.length; t++) {
					let r = [
						E[t][o],
						E[t][s],
						E[t - 1][o],
						E[t - 1][s]
					];
					if (w(r[0].clone().add(r[1]).add(r[2]).add(r[3]).multiplyScalar(.25))) continue;
					let i = a[t - 1], c = a[t];
					e.index.push(i[n], i[n + 1], c[n], i[n + 1], c[n + 1], c[n]);
				}
				w(O[o]) || e.index.push(c[n], c[n + 1], i[n], c[n + 1], i[n + 1], i[n], r, i[n], i[n + 1]);
			}
		}
		if (s.noLeaves) continue;
		let A = r ? c && v ? 3 : 0 : v ? c ? 21 : u ? 8 : 14 : u ? 2 : 6;
		for (let t = 0; t < A; t++) {
			let n = Math.floor(t / 3), i = c && !r ? m + l * (n + .19 * _(400 + n)) / Math.ceil(A / 3) + (t % 3 - 1) * .241 : m + l * (t + .32 * _(t)) / A, o = t % 3 == 0, u = C(i, o ? .12 : .42, o ? .79 : .686), d = (_(60 + t) - .5) * .26, p = g * (o ? .77 : c ? .81 : .715) * (.88 + .24 * _(31 + t)), v = p * (.393 + .09 * _(88 + t)), y = (o ? .48 : c ? 1.05 : .99) * (.78 + .42 * _(135 + t)), b = u.clone().add(new a(p * tn(i), -p * y, p * en(i)));
			if (w(b) || w(u.clone().lerp(b, .72))) continue;
			let S = [];
			for (let n of r ? [
				0,
				.54,
				1
			] : [
				0,
				.31,
				.65,
				.855,
				1
			]) {
				let c = en(n * Math.PI), l = i + d * n, m = u.clone().add(new a(p * n * tn(l), p * (.125 * c - y * n * n), p * n * en(l))), g = s.rectangle ? 1 : n === 0 ? .51 : n === 1 ? .17 : n > .8 ? .69 : .99, b = (r ? [-1, 1] : [
					-1,
					0,
					1
				]).map((r) => {
					let i = m.clone().add(new a(-en(l) * r, d * r - .27 * Math.abs(r), tn(l) * r).multiplyScalar(g * v)), s = o ? n < .4 ? 5 : n < 1 ? 6 : 7 : n < .4 ? 4 : n < 1 ? 5 : 3, c = Y(e, i, (h + 3 * t) % 10, .5 + .49 * r * g, .02 + .96 * n, f[s], x * (.86 + .23 * _(t + 151)), .32 * n);
					return e.leafNormals.push(c, tn(l + r * .44) * (.48 + n), 1.18 - n, en(l + r * .44) * (.48 + n)), c;
				});
				S.length && e.join(S, b, !1), S = b;
			}
		}
	}
}
// src/world/oak5-branches.json
var on = /*#__PURE__*/ JSON.parse("[[{\"vertices\":[[0.0458,0,-0.0038,14,0,0,0.9,-1,0.9965,0,-0.0831],[-0.0241,0.0373,-0.012,14,0.3333,0,0.9,-1,-0.5235,0.8112,-0.2606],[-0.0218,-0.0373,0.0158,14,0.6667,0,0.9,-1,-0.4731,-0.8112,0.3437],[0.0458,0,-0.0038,14,1,0,0.9,-1,0.9965,0,-0.0831],[0.0529,0.063,0.1565,14,0,0.3333,0.9,-1,0.9965,0,-0.083],[0.0033,0.0895,0.1507,14,0.3333,0.3333,0.9,-1,-0.5234,0.8112,-0.2606],[0.0049,0.0365,0.1704,14,0.6667,0.3333,0.9,-1,-0.4731,-0.8112,0.3436],[0.0529,0.063,0.1565,14,1,0.3333,0.9,-1,0.9965,0,-0.083],[0.0194,0.1099,0.3315,14,0,0.6667,0.9,-1,0.9558,0,0.2941],[-0.0074,0.1264,0.3201,14,0.3333,0.6667,0.9,-1,-0.4318,0.8518,-0.2967],[-0.0092,0.0935,0.3259,14,0.6667,0.6667,0.9,-1,-0.5239,-0.8518,0.0026],[0.0194,0.1099,0.3315,14,1,0.6667,0.9,-1,0.9558,0,0.2941],[-0.0543,0.14,0.5018,14,0,1,0.9,-1,0.9558,0,0.2941],[-0.0626,0.1451,0.4982,14,0.3333,1,0.9,-1,-0.4318,0.8518,-0.2967],[-0.0631,0.1349,0.5,14,0.6667,1,0.9,-1,-0.5239,-0.8518,0.0026],[-0.0543,0.14,0.5018,14,1,1,0.9,-1,0.9558,0,0.2941],[-0.0075,0.049,0.0673,1,0.36,0.01,0.6931,0.3356,0.1221,0.9416,-0.3138],[0.0125,0.0521,0.1255,1,0.5,0.01,0.6931,0.3356,0.2775,0.9519,0.1301],[0.0326,0.0207,0.1838,1,0.64,0.01,0.6931,0.3356,0.3614,0.7972,0.4835],[-0.1659,0.102,-0.0227,1,0.035,0.29,0.7799,0.4028,0.06,0.9442,-0.3237],[-0.0993,0.1123,0.1707,1,0.5,0.29,0.7799,0.4028,0.2331,0.9571,0.1721],[-0.0326,0.0079,0.3642,1,0.965,0.29,0.7799,0.4028,0.3274,0.7732,0.5431],[-0.2976,0.1183,0.0174,1,0,0.61,0.8791,0.4796,-0.0309,0.9414,-0.336],[-0.2259,0.1293,0.2255,1,0.5,0.61,0.8791,0.4796,0.1663,0.9583,0.2325],[-0.1543,0.0171,0.4335,1,1,0.61,0.8791,0.4796,0.2791,0.7345,0.6186],[-0.367,0.0966,0.1062,1,0.145,0.83,0.9473,0.5324,-0.1095,0.9325,-0.3443],[-0.3162,0.1044,0.2539,1,0.5,0.83,0.9473,0.5324,0.1069,0.9529,0.2838],[-0.2653,0.0248,0.4016,1,0.855,0.83,0.9473,0.5324,0.2389,0.6988,0.6743],[-0.3958,0.0714,0.234,1,0.42,0.99,0.9969,0.5708,-0.1767,0.9201,-0.3497],[-0.3843,0.0731,0.2673,1,0.5,0.99,0.9969,0.5708,0.0548,0.9435,0.3269],[-0.3729,0.0552,0.3006,1,0.58,0.99,0.9969,0.5708,0.2057,0.6672,0.7159],[-0.0003,0.0423,0.2469,4,0.36,0.01,0.7044,0.3582,-0.3641,0.8006,0.4758],[0.0269,0.0758,0.1885,4,0.5,0.01,0.7044,0.3582,-0.2355,0.962,0.1384],[0.0541,0.0732,0.1301,4,0.64,0.01,0.7044,0.3582,-0.0332,0.9556,-0.2929],[0.0744,0.0226,0.4378,4,0.035,0.29,0.7912,0.4254,-0.2913,0.7757,0.5598],[0.1648,0.1338,0.2439,4,0.5,0.29,0.7912,0.4254,-0.1373,0.9672,0.2135],[0.2552,0.1253,0.0501,4,0.965,0.29,0.7912,0.4254,0.0879,0.9592,-0.2687],[0.2202,0.0035,0.5265,4,0,0.61,0.8904,0.5022,-0.1891,0.7271,0.6599],[0.3174,0.1231,0.3181,4,0.5,0.61,0.8904,0.5022,0.0075,0.9488,0.3159],[0.4146,0.1139,0.1096,4,1,0.61,0.8904,0.5022,0.259,0.9388,-0.227],[0.3481,-0.0225,0.5281,4,0.145,0.83,0.9586,0.555,-0.1077,0.6786,0.7266],[0.4171,0.0625,0.3801,4,0.5,0.83,0.9586,0.555,0.1269,0.9108,0.3928],[0.4861,0.0559,0.2321,4,0.855,0.83,0.9586,0.555,0.3938,0.8999,-0.1873],[0.4728,-0.0213,0.4614,4,0.42,0.99,1.0082,0.5934,-0.0441,0.635,0.7712],[0.4883,-0.0021,0.428,4,0.5,0.99,1.0082,0.5934,0.2211,0.866,0.4486],[0.5039,-0.0036,0.3947,4,0.58,0.99,1.0082,0.5934,0.4959,0.8549,-0.1525],[-0.0461,0.0968,0.2617,0,0.36,0.01,0.6707,0.4484,-0.2104,0.9313,-0.2974],[0.0046,0.1075,0.3058,0,0.5,0.01,0.6707,0.4484,0.1475,0.989,0.0066],[0.0554,0.0806,0.3499,0,0.64,0.01,0.6707,0.4484,0.4453,0.8496,0.2826],[-0.2595,0.1195,0.2728,0,0.035,0.29,0.7575,0.5156,-0.3181,0.9205,-0.2271],[-0.0911,0.1552,0.4192,0,0.5,0.29,0.7575,0.5156,0.0709,0.9909,0.1148],[0.0774,0.0659,0.5656,0,0.965,0.29,0.7575,0.5156,0.4034,0.8254,0.3949],[-0.3944,0.0942,0.3802,0,0,0.61,0.8567,0.5924,-0.4578,0.8804,-0.124],[-0.2133,0.1326,0.5377,0,0.5,0.61,0.8567,0.5924,-0.04,0.9634,0.2651],[-0.0322,0.0366,0.6951,0,1,0.61,0.8567,0.5924,0.3384,0.7741,0.535],[-0.4284,0.0365,0.5053,0,0.145,0.83,0.9249,0.6452,-0.558,0.8289,-0.0398],[-0.2998,0.0638,0.617,0,0.5,0.83,0.9249,0.6452,-0.1289,0.916,0.38],[-0.1712,-0.0044,0.7288,0,0.855,0.83,0.9249,0.6452,0.2824,0.721,0.6328],[-0.3878,-0.0129,0.6528,0,0.42,0.99,0.9745,0.6836,-0.6283,0.7775,0.0264],[-0.3589,-0.0067,0.678,0,0.5,0.99,0.9745,0.6836,-0.197,0.8634,0.4645],[-0.3299,-0.0221,0.7032,0,0.58,0.99,0.9745,0.6836,0.2366,0.6727,0.7011],[-0.0613,0.0881,0.4138,2,0.36,0.01,0.7261,0.5944,-0.6113,0.7728,0.1706],[-0.0126,0.1218,0.3784,2,0.5,0.01,0.7261,0.5944,-0.3618,0.9299,-0.0663],[0.0361,0.1218,0.343,2,0.64,0.01,0.7261,0.5944,0.0122,0.9398,-0.3415],[-0.0998,0.0763,0.6078,2,0.035,0.29,0.8129,0.6616,-0.5831,0.7557,0.2981],[0.062,0.1882,0.4903,2,0.5,0.29,0.8129,0.6616,-0.308,0.9491,0.0661],[0.2238,0.1882,0.3728,2,0.965,0.29,0.8129,0.6616,0.118,0.9622,-0.2456],[-0.031,0.0657,0.7477,2,0,0.61,0.9121,0.7384,-0.5293,0.712,0.4613],[0.143,0.1861,0.6214,2,0.5,0.61,0.9121,0.7384,-0.2168,0.9412,0.259],[0.3169,0.1861,0.495,2,1,0.61,0.9121,0.7384,0.2708,0.9581,-0.0934],[0.0818,0.0457,0.7963,2,0.145,0.83,0.9803,0.7912,-0.4765,0.6632,0.5771],[0.2053,0.1312,0.7066,2,0.5,0.83,0.9803,0.7912,-0.1333,0.9019,0.4109],[0.3288,0.1312,0.6168,2,0.855,0.83,0.9803,0.7912,0.3893,0.9203,0.0376],[0.2291,0.0508,0.7842,2,0.42,0.99,1.0299,0.8296,-0.4302,0.6176,0.6584],[0.257,0.0701,0.764,2,0.5,0.99,1.0299,0.8296,-0.0637,0.8502,0.5225],[0.2848,0.0701,0.7438,2,0.58,0.99,1.0299,0.8296,0.4749,0.8686,0.1415],[-0.1166,0.1207,0.4408,7,0.36,0.01,0.6502,0.578,-0.3407,0.9299,-0.1387],[-0.0414,0.1328,0.4487,7,0.5,0.01,0.6502,0.578,0.1262,0.9874,-0.0959],[0.0338,0.1026,0.4566,7,0.64,0.01,0.6502,0.578,0.5278,0.8485,-0.0384],[-0.319,0.1435,0.5941,7,0.035,0.29,0.737,0.6452,-0.3947,0.9177,0.0445],[-0.0693,0.1837,0.6204,7,0.5,0.29,0.737,0.6452,0.1181,0.9874,0.105],[0.1805,0.0833,0.6466,7,0.965,0.29,0.737,0.6452,0.5511,0.8234,0.1351],[-0.3578,0.0895,0.7895,7,0,0.61,0.8362,0.722,-0.4441,0.8491,0.286],[-0.0893,0.1327,0.8177,7,0.5,0.61,0.8362,0.722,0.0994,0.9229,0.372],[0.1792,0.0247,0.846,7,1,0.61,0.8362,0.722,0.5557,0.7526,0.3532],[-0.279,-0.0072,0.935,7,0.145,0.83,0.9044,0.7748,-0.4618,0.764,0.4505],[-0.0883,0.0235,0.955,7,0.5,0.83,0.9044,0.7748,0.0807,0.8306,0.551],[0.1023,-0.0532,0.975,7,0.855,0.83,0.9044,0.7748,0.5408,0.677,0.4991],[-0.1257,-0.0928,1.0508,7,0.42,0.99,0.954,0.8132,-0.4647,0.6872,0.5584],[-0.0827,-0.0859,1.0553,7,0.5,0.99,0.954,0.8132,0.0655,0.7443,0.6646],[-0.0397,-0.1032,1.0598,7,0.58,0.99,0.954,0.8132,0.5212,0.6116,0.5952],[-0.0288,0.0723,0.2824,1,0.36,0.01,0.7451,0.6688,-0.6633,0.6878,-0.295],[0.017,0.1008,0.2693,1,0.5,0.01,0.7451,0.6688,-0.39,0.8014,-0.4535],[0.0628,0.1027,0.2561,1,0.64,0.01,0.7451,0.6688,-0.0073,0.8181,-0.575],[-0.1079,0.1052,0.4158,1,0.035,0.29,0.8319,0.736,-0.6991,0.6736,-0.2399],[0.0441,0.2001,0.3722,1,0.5,0.29,0.8319,0.736,-0.4115,0.8124,-0.4131],[0.196,0.2064,0.3286,1,0.965,0.29,0.8319,0.736,0.0206,0.8341,-0.5512],[-0.0766,0.1593,0.5333,1,0,0.61,0.9311,0.8128,-0.7433,0.649,-0.1623],[0.0868,0.2613,0.4864,1,0.5,0.61,0.9311,0.8128,-0.4422,0.8255,-0.3507],[0.2502,0.2681,0.4396,1,1,0.61,0.9311,0.8128,0.0632,0.8559,-0.5132],[0.0035,0.1945,0.5973,1,0.145,0.83,0.9993,0.8656,-0.7745,0.6249,-0.0981],[0.1196,0.2669,0.564,1,0.5,0.83,0.9993,0.8656,-0.468,0.8338,-0.293],[0.2356,0.2717,0.5307,1,0.855,0.83,0.9993,0.8656,0.1021,0.8732,-0.4766],[0.1146,0.2409,0.6287,1,0.42,0.99,1.0489,0.904,-0.7968,0.6025,-0.0452],[0.1407,0.2572,0.6212,1,0.5,0.99,1.0489,0.904,-0.4894,0.8383,-0.2404],[0.1669,0.2583,0.6137,1,0.58,0.99,1.0489,0.904,0.1373,0.8865,-0.442]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,19,20,17,19,17,16,20,21,18,20,18,17,22,23,20,22,20,19,23,24,21,23,21,20,25,26,23,25,23,22,26,27,24,26,24,23,28,29,26,28,26,25,29,30,27,29,27,26,34,35,32,34,32,31,35,36,33,35,33,32,37,38,35,37,35,34,38,39,36,38,36,35,40,41,38,40,38,37,41,42,39,41,39,38,43,44,41,43,41,40,44,45,42,44,42,41,49,50,47,49,47,46,50,51,48,50,48,47,52,53,50,52,50,49,53,54,51,53,51,50,55,56,53,55,53,52,56,57,54,56,54,53,58,59,56,58,56,55,59,60,57,59,57,56,64,65,62,64,62,61,65,66,63,65,63,62,67,68,65,67,65,64,68,69,66,68,66,65,70,71,68,70,68,67,71,72,69,71,69,68,73,74,71,73,71,70,74,75,72,74,72,71,79,80,77,79,77,76,80,81,78,80,78,77,82,83,80,82,80,79,83,84,81,83,81,80,85,86,83,85,83,82,86,87,84,86,84,83,88,89,86,88,86,85,89,90,87,89,87,86,94,95,92,94,92,91,95,96,93,95,93,92,97,98,95,97,95,94,98,99,96,98,96,95,100,101,98,100,98,97,101,102,99,101,99,98,103,104,101,103,101,100,104,105,102,104,102,101]},{\"vertices\":[[0.0458,0,-0.0038,14,0,0,0.9,-1,0.9965,0,-0.0831],[-0.0241,0.0373,-0.012,14,0.3333,0,0.9,-1,-0.5235,0.8112,-0.2606],[-0.0218,-0.0373,0.0158,14,0.6667,0,0.9,-1,-0.4731,-0.8112,0.3437],[0.0458,0,-0.0038,14,1,0,0.9,-1,0.9965,0,-0.0831],[0.0458,0.09,0.2429,14,0,0.5,0.9,-1,0.9937,0,0.1122],[0.0078,0.1117,0.2325,14,0.3333,0.5,0.9,-1,-0.4705,0.8336,-0.2893],[0.0064,0.0683,0.2446,14,0.6667,0.5,0.9,-1,-0.5232,-0.8336,0.1771],[0.0458,0.09,0.2429,14,1,0.5,0.9,-1,0.9937,0,0.1122],[-0.0543,0.14,0.5018,14,0,1,0.9,-1,0.9558,0,0.2941],[-0.0626,0.1451,0.4982,14,0.3333,1,0.9,-1,-0.4318,0.8518,-0.2967],[-0.0631,0.1349,0.5,14,0.6667,1,0.9,-1,-0.5239,-0.8518,0.0026],[-0.0543,0.14,0.5018,14,1,1,0.9,-1,0.9558,0,0.2941],[-0.0504,0.0613,0.022,1,0.23,0.07,0.7117,0.35,0.11,0.9424,-0.3158],[0.0269,0.0067,0.2466,1,0.77,0.07,0.7117,0.35,0.3547,0.7927,0.4958],[-0.2768,0.1202,0.0116,1,0.005,0.56,0.8636,0.4676,-0.015,0.9424,-0.334],[-0.135,0.02,0.4235,1,0.995,0.56,0.8636,0.4676,0.2874,0.7415,0.6063],[-0.4223,0.0688,0.1439,1,0.205,0.98,0.9938,0.5684,-0.1722,0.921,-0.3494],[-0.3378,0.0091,0.3893,1,0.795,0.98,0.9938,0.5684,0.2079,0.6693,0.7133],[0.0039,0.0274,0.313,4,0.23,0.07,0.723,0.3726,-0.3498,0.7964,0.4933],[0.1089,0.087,0.0878,4,0.77,0.07,0.723,0.3726,-0.0095,0.9574,-0.2885],[0.1979,0.0127,0.5115,4,0.005,0.56,0.8749,0.4902,-0.2064,0.7364,0.6443],[0.3904,0.122,0.0988,4,0.995,0.56,0.8749,0.4902,0.23,0.9445,-0.2347],[0.4265,-0.0683,0.548,4,0.205,0.98,1.0051,0.591,-0.0482,0.638,0.7686],[0.5412,-0.0032,0.302,4,0.795,0.98,1.0051,0.591,0.4895,0.8582,-0.1548],[-0.1129,0.1007,0.2457,0,0.23,0.07,0.6893,0.4628,-0.2321,0.9304,-0.2838],[0.0827,0.0696,0.4158,0,0.77,0.07,0.6893,0.4628,0.4374,0.8457,0.3056],[-0.3729,0.1044,0.3639,0,0.005,0.56,0.8412,0.5804,-0.4352,0.8891,-0.1417],[-0.0143,0.0474,0.6756,0,0.995,0.56,0.8412,0.5804,0.3498,0.7841,0.5127],[-0.4622,-0.0246,0.5812,0,0.205,0.98,0.9714,0.6812,-0.624,0.7811,0.0222],[-0.2485,-0.0586,0.767,0,0.795,0.98,0.9714,0.6812,0.2396,0.6759,0.6969],[-0.0897,0.075,0.47,2,0.23,0.07,0.7447,0.6088,-0.6065,0.7704,0.1964],[0.0981,0.14,0.3335,2,0.77,0.07,0.7447,0.6088,0.0327,0.9457,-0.3235],[-0.0423,0.0735,0.7263,2,0.005,0.56,0.8966,0.7264,-0.5395,0.7209,0.4351],[0.3021,0.1927,0.4761,2,0.995,0.56,0.8966,0.7264,0.2449,0.962,-0.1204],[0.151,0.0032,0.8351,2,0.205,0.98,1.0268,0.8272,-0.4333,0.6206,0.6535],[0.3562,0.0743,0.6859,2,0.795,0.98,1.0268,0.8272,0.4697,0.8725,0.1349],[-0.1921,0.1261,0.4703,7,0.23,0.07,0.6688,0.5924,-0.3525,0.9302,-0.1025],[0.0979,0.0911,0.5008,7,0.77,0.07,0.6688,0.5924,0.5338,0.8456,-0.0034],[-0.3537,0.1067,0.7588,7,0.005,0.56,0.8207,0.71,-0.4379,0.8643,0.2474],[0.178,0.0425,0.8147,7,0.995,0.56,0.8207,0.71,0.5569,0.7669,0.3189],[-0.2415,-0.104,1.0324,7,0.205,0.98,0.9509,0.8108,-0.4648,0.6922,0.5521],[0.0753,-0.1422,1.0657,7,0.795,0.98,0.9509,0.8108,0.5226,0.6159,0.5896],[-0.0661,0.0695,0.3168,1,0.23,0.07,0.7637,0.6832,-0.6707,0.6852,-0.284],[0.1104,0.1283,0.2662,1,0.77,0.07,0.7637,0.6832,-0.0019,0.8213,-0.5704],[-0.0824,0.1551,0.5152,1,0.005,0.56,0.9156,0.8008,-0.7362,0.6536,-0.1756],[0.2412,0.2628,0.4224,1,0.995,0.56,0.9156,0.8008,0.0556,0.8523,-0.5202],[0.0431,0.1979,0.6452,1,0.205,0.98,1.0458,0.9016,-0.7955,0.6041,-0.0486],[0.236,0.2621,0.5899,1,0.795,0.98,1.0458,0.9016,0.1349,0.8856,-0.4444]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38,44,45,43,44,43,42,46,47,45,46,45,44]}],[{\"vertices\":[[0.0431,0,-0.016,14,0,0,0.9,-1,0.9374,0,-0.3482],[-0.0276,0.0359,-0.0082,14,0.3333,0,0.9,-1,-0.5997,0.7801,-0.1784],[-0.0155,-0.0359,0.0242,14,0.6667,0,0.9,-1,-0.3377,-0.7801,0.5267],[0.0431,0,-0.016,14,1,0,0.9,-1,0.9374,0,-0.3482],[0.1433,0.1412,0.2489,14,0,0.25,0.9,-1,0.9513,0,-0.3084],[0.0879,0.1695,0.2531,14,0.3333,0.25,0.9,-1,-0.5877,0.7861,-0.1915],[0.096,0.1129,0.278,14,0.6667,0.25,0.9,-1,-0.3635,-0.7861,0.4999],[0.1433,0.1412,0.2489,14,1,0.25,0.9,-1,0.9513,0,-0.3084],[0.1363,0.241,0.5419,14,0,0.5,0.9,-1,0.9806,0,0.196],[0.0992,0.2628,0.5286,14,0.3333,0.5,0.9,-1,-0.4474,0.8379,-0.3127],[0.0969,0.2192,0.5398,14,0.6667,0.5,0.9,-1,-0.5332,-0.8379,0.1167],[0.1363,0.241,0.5419,14,1,0.5,0.9,-1,0.9806,0,0.196],[0.1447,0.2616,0.7916,14,0,0.75,0.9,-1,0.885,0,-0.4657],[0.1246,0.2752,0.805,14,0.3333,0.75,0.9,-1,-0.3683,0.8513,0.3738],[0.1223,0.248,0.8005,14,0.6667,0.75,0.9,-1,-0.5166,-0.8513,0.0919],[0.1447,0.2616,0.7916,14,1,0.75,0.9,-1,0.885,0,-0.4657],[0.2851,0.19,1.0169,14,0,1,0.9,-1,0.8574,0,-0.5146],[0.278,0.195,1.0225,14,0.3333,1,0.9,-1,-0.3294,0.8442,0.4229],[0.2768,0.185,1.0205,14,0.6667,1,0.9,-1,-0.5281,-0.8442,0.0917],[0.2851,0.19,1.0169,14,1,1,0.9,-1,0.8574,0,-0.5146],[0.0262,0.1429,0.1419,11,0.36,0.03,0.6993,0.2564,-0.0062,0.9706,-0.2407],[0.079,0.1429,0.2501,11,0.5,0.03,0.6993,0.2564,0.2044,0.9595,0.1937],[0.1318,0.0754,0.3584,11,0.64,0.03,0.6993,0.2564,0.3406,0.7877,0.5134],[-0.3056,0.2185,0.0433,11,0.07,0.33,0.7923,0.3284,-0.1517,0.9682,-0.1989],[-0.1435,0.2185,0.3757,11,0.5,0.33,0.7923,0.3284,0.0855,0.9545,0.2858],[0.0186,0.0114,0.708,11,0.93,0.33,0.7923,0.3284,0.2532,0.7538,0.6063],[-0.5684,0.1635,0.1249,11,0,0.65,0.8915,0.4052,-0.3384,0.931,-0.1367],[-0.3799,0.1635,0.5114,11,0.5,0.65,0.8915,0.4052,-0.0734,0.9149,0.3968],[-0.1914,-0.0773,0.8979,11,1,0.65,0.8915,0.4052,0.141,0.695,0.705],[-0.6957,0.0604,0.2324,11,0.055,0.84,0.9504,0.4508,-0.4584,0.8841,-0.091],[-0.5279,0.0604,0.5764,11,0.5,0.84,0.9504,0.4508,-0.1801,0.8675,0.4636],[-0.3601,-0.1539,0.9204,11,0.945,0.84,0.9504,0.4508,0.0669,0.6477,0.759],[-0.7126,-0.0485,0.4887,11,0.335,0.99,0.9969,0.4868,-0.5525,0.832,-0.0513],[-0.6504,-0.0485,0.6162,11,0.5,0.99,0.9969,0.4868,-0.2669,0.8158,0.5131],[-0.5881,-0.1279,0.7438,11,0.665,0.99,0.9969,0.4868,0.0058,0.604,0.797],[0.1171,0.155,0.5719,12,0.36,0.03,0.7106,0.2946,-0.1711,0.7978,0.5782],[0.1519,0.223,0.4507,12,0.5,0.03,0.7106,0.2946,-0.0741,0.9689,0.236],[0.1866,0.2205,0.3296,12,0.64,0.03,0.7106,0.2946,0.0598,0.9712,-0.2308],[0.289,0.0485,0.8759,12,0.07,0.33,0.8036,0.3666,0.0064,0.7489,0.6626],[0.3957,0.2575,0.5039,12,0.5,0.33,0.8036,0.3666,0.1526,0.9343,0.3221],[0.5023,0.2497,0.1319,12,0.93,0.33,0.8036,0.3666,0.2981,0.9368,-0.1829],[0.5241,-0.1126,1.0197,12,0,0.65,0.9028,0.4434,0.2071,0.6564,0.7254],[0.6481,0.1304,0.5871,12,0.5,0.65,0.9028,0.4434,0.4059,0.8226,0.3982],[0.7721,0.1214,0.1545,12,1,0.65,0.9028,0.4434,0.5539,0.8249,-0.1129],[0.6823,-0.2454,1.04,12,0.055,0.84,0.9617,0.489,0.3197,0.5861,0.7445],[0.7927,-0.0291,0.655,12,0.5,0.84,0.9617,0.489,0.5382,0.7264,0.4275],[0.9031,-0.0371,0.27,12,0.945,0.84,0.9617,0.489,0.6819,0.7283,-0.0678],[0.8647,-0.2701,0.8556,12,0.335,0.99,1.0082,0.525,0.4007,0.5262,0.75],[0.9056,-0.1899,0.7129,12,0.5,0.99,1.0082,0.525,0.6258,0.643,0.4415],[0.9466,-0.1929,0.5701,12,0.665,0.99,1.0082,0.525,0.7638,0.6445,-0.0335],[-0.0354,0.2632,0.6349,10,0.36,0.03,0.6769,0.4434,-0.2341,0.9384,-0.2541],[0.0822,0.281,0.7055,10,0.5,0.03,0.6769,0.4434,0.1767,0.9842,-0.0128],[0.1998,0.222,0.7762,10,0.64,0.03,0.6769,0.4434,0.5089,0.8361,0.2047],[-0.4152,0.2879,0.7181,10,0.07,0.33,0.7699,0.5154,-0.3852,0.9204,-0.0675],[-0.054,0.3427,0.9352,10,0.5,0.33,0.7699,0.5154,0.0614,0.9756,0.2107],[0.3072,0.1615,1.1522,10,0.93,0.33,0.7699,0.5154,0.4371,0.8028,0.4056],[-0.6491,0.1656,0.9099,10,0,0.65,0.8691,0.5922,-0.5383,0.8266,0.164],[-0.229,0.2293,1.1622,10,0.5,0.65,0.8691,0.5922,-0.0858,0.8799,0.4674],[0.191,0.0186,1.4146,10,1,0.65,0.8691,0.5922,0.3263,0.7153,0.6179],[-0.7093,0.0134,1.071,10,0.055,0.84,0.928,0.6378,-0.6081,0.7365,0.2962],[-0.3355,0.0701,1.2956,10,0.5,0.84,0.928,0.6378,-0.1703,0.7817,0.5999],[0.0383,-0.1174,1.5202,10,0.945,0.84,0.928,0.6378,0.25,0.6408,0.7258],[-0.5501,-0.1148,1.3224,10,0.335,0.99,0.9745,0.6738,-0.648,0.655,0.3887],[-0.4115,-0.0938,1.4056,10,0.5,0.99,0.9745,0.6738,-0.2289,0.692,0.6846],[-0.2729,-0.1633,1.4889,10,0.665,0.99,0.9745,0.6738,0.1885,0.5749,0.7962],[0.0591,0.1838,0.927,13,0.36,0.03,0.7323,0.4982,-0.5556,0.7753,0.3004],[0.1693,0.2594,0.8659,13,0.5,0.03,0.7323,0.4982,-0.266,0.954,0.1381],[0.2795,0.2644,0.8048,13,0.64,0.03,0.7323,0.4982,0.1563,0.983,-0.0962],[-0.0612,0.0661,1.2784,13,0.07,0.33,0.8253,0.5702,-0.5027,0.7281,0.4661],[0.2773,0.2983,1.0907,13,0.5,0.33,0.8253,0.5702,-0.1837,0.9226,0.3393],[0.6158,0.3138,0.9031,13,0.93,0.33,0.8253,0.5702,0.2793,0.9559,0.0913],[-0.0072,-0.0858,1.5521,13,0,0.65,0.9245,0.647,-0.422,0.6449,0.6372],[0.3864,0.1842,1.3339,13,0.5,0.65,0.9245,0.647,-0.0739,0.8267,0.5578],[0.78,0.2022,1.1158,13,1,0.65,0.9245,0.647,0.4083,0.8584,0.3104],[0.1152,-0.2039,1.6646,13,0.055,0.84,0.9834,0.6926,-0.3651,0.5819,0.7267],[0.4655,0.0364,1.4704,13,0.5,0.84,0.9834,0.6926,-0.0053,0.7415,0.671],[0.8158,0.0525,1.2762,13,0.945,0.84,0.9834,0.6926,0.4715,0.7691,0.4315],[0.4101,-0.202,1.6435,13,0.335,0.99,1.0299,0.7286,-0.3176,0.5276,0.7879],[0.5399,-0.1129,1.5715,13,0.5,0.99,1.0299,0.7286,0.0466,0.665,0.7454],[0.6698,-0.107,1.4995,13,0.665,0.99,1.0299,0.7286,0.5108,0.6883,0.5151],[0.1754,0.1702,0.9809,2,0.36,0.01,0.6502,0.5976,-0.5169,0.847,-0.1241],[0.256,0.2035,0.9908,2,0.5,0.01,0.6502,0.5976,-0.1159,0.9896,-0.085],[0.3366,0.1913,1.0007,2,0.64,0.01,0.6502,0.5976,0.352,0.9357,-0.0237],[-0.0443,0.139,1.1373,2,0.035,0.29,0.737,0.6648,-0.5758,0.8166,0.0417],[0.2234,0.2496,1.1701,2,0.5,0.29,0.737,0.6648,-0.1536,0.9813,0.1162],[0.4911,0.2091,1.203,2,0.965,0.29,0.737,0.6648,0.3597,0.9174,0.1704],[-0.0891,0.0689,1.3413,2,0,0.61,0.8362,0.7416,-0.6241,0.74,0.2509],[0.1988,0.1878,1.3767,2,0.5,0.61,0.8362,0.7416,-0.1938,0.9057,0.3771],[0.4866,0.1443,1.412,2,1,0.61,0.8362,0.7416,0.3491,0.8403,0.4148],[-0.0066,-0.0168,1.4955,2,0.145,0.83,0.9044,0.7944,-0.6387,0.6622,0.3919],[0.1977,0.0676,1.5206,2,0.5,0.83,0.9044,0.7944,-0.2138,0.8086,0.5481],[0.4021,0.0367,1.5457,2,0.855,0.83,0.9044,0.7944,0.3273,0.7509,0.5736],[0.1561,-0.0703,1.6203,2,0.42,0.99,0.954,0.8328,-0.639,0.5964,0.4858],[0.2022,-0.0513,1.626,2,0.5,0.99,0.954,0.8328,-0.2229,0.7216,0.6554],[0.2482,-0.0582,1.6316,2,0.58,0.99,0.954,0.8328,0.3053,0.6727,0.674],[0.0564,0.2112,0.5386,5,0.36,0.01,0.7451,0.5968,-0.0697,0.7004,-0.7103],[0.0955,0.2595,0.5966,5,0.5,0.01,0.7451,0.5968,0.151,0.8468,-0.5099],[0.1347,0.2686,0.6546,5,0.64,0.01,0.7451,0.5968,0.409,0.8965,-0.1705],[-0.1664,0.2188,0.4886,5,0.035,0.29,0.8319,0.664,-0.1197,0.6736,-0.7294],[-0.0364,0.3792,0.6814,5,0.5,0.29,0.8319,0.664,0.1107,0.8429,-0.5265],[0.0936,0.4094,0.8741,5,0.965,0.29,0.8319,0.664,0.3985,0.9047,-0.1505],[-0.3169,0.2771,0.586,5,0,0.61,0.9311,0.7408,-0.1851,0.6344,-0.7505],[-0.1771,0.4496,0.7933,5,0.5,0.61,0.9311,0.7408,0.0524,0.8345,-0.5485],[-0.0373,0.4821,1.0005,5,1,0.61,0.9311,0.7408,0.3824,0.9161,-0.1205],[-0.3702,0.3285,0.7274,5,0.145,0.83,0.9993,0.7936,-0.2355,0.601,-0.7638],[-0.2709,0.451,0.8745,5,0.5,0.83,0.9993,0.7936,0.0022,0.8246,-0.5656],[-0.1716,0.4741,1.0217,5,0.855,0.83,0.9993,0.7936,0.3675,0.9253,-0.0935],[-0.3638,0.4075,0.8971,5,0.42,0.99,1.0489,0.832,-0.2749,0.5728,-0.7722],[-0.3414,0.4351,0.9302,5,0.5,0.99,1.0489,0.832,-0.041,0.8142,-0.5791],[-0.319,0.4403,0.9634,5,0.58,0.99,1.0489,0.832,0.3539,0.9327,-0.0692],[0.0506,0.2663,0.7914,9,0.36,0.01,0.633,0.6878,-0.5297,0.8347,-0.1505],[0.107,0.2749,0.7369,9,0.5,0.01,0.633,0.6878,-0.2383,0.8597,-0.4518],[0.1634,0.2396,0.6825,9,0.64,0.01,0.633,0.6878,0.0604,0.7528,-0.6555],[0.0271,0.3675,1.0205,9,0.035,0.29,0.7198,0.755,-0.5202,0.8495,-0.088],[0.2144,0.3961,0.8396,9,0.5,0.29,0.7198,0.755,-0.1895,0.8826,-0.4303],[0.4017,0.279,0.6587,9,0.965,0.29,0.7198,0.755,0.1366,0.7468,-0.6509],[0.1425,0.429,1.1447,9,0,0.61,0.819,0.8318,-0.5015,0.8651,0.0071],[0.344,0.4598,0.9502,9,0.5,0.61,0.819,0.8318,-0.1127,0.9121,-0.3943],[0.5454,0.3338,0.7557,9,1,0.61,0.819,0.8318,0.243,0.7308,-0.6378],[0.2835,0.4295,1.1707,9,0.145,0.83,0.8872,0.8846,-0.4806,0.872,0.0927],[0.4265,0.4514,1.0326,9,0.5,0.83,0.8872,0.8846,-0.0407,0.9328,-0.358],[0.5695,0.3619,0.8945,9,0.855,0.83,0.8872,0.8846,0.3297,0.7109,-0.6212],[0.4471,0.4206,1.1306,9,0.42,0.99,0.9368,0.923,-0.4589,0.8724,0.1682],[0.4793,0.4255,1.0995,9,0.5,0.99,0.9368,0.923,0.0254,0.9462,-0.3226],[0.5115,0.4054,1.0684,9,0.58,0.99,0.9368,0.923,0.3998,0.6899,-0.6035]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,12,13,16,13,17,16,13,14,17,14,18,17,14,15,18,15,19,18,23,24,21,23,21,20,24,25,22,24,22,21,26,27,24,26,24,23,27,28,25,27,25,24,29,30,27,29,27,26,30,31,28,30,28,27,32,33,30,32,30,29,33,34,31,33,31,30,38,39,36,38,36,35,39,40,37,39,37,36,41,42,39,41,39,38,42,43,40,42,40,39,44,45,42,44,42,41,45,46,43,45,43,42,47,48,45,47,45,44,48,49,46,48,46,45,53,54,51,53,51,50,54,55,52,54,52,51,56,57,54,56,54,53,57,58,55,57,55,54,59,60,57,59,57,56,60,61,58,60,58,57,62,63,60,62,60,59,63,64,61,63,61,60,68,69,66,68,66,65,69,70,67,69,67,66,71,72,69,71,69,68,72,73,70,72,70,69,74,75,72,74,72,71,75,76,73,75,73,72,77,78,75,77,75,74,78,79,76,78,76,75,83,84,81,83,81,80,84,85,82,84,82,81,86,87,84,86,84,83,87,88,85,87,85,84,89,90,87,89,87,86,90,91,88,90,88,87,92,93,90,92,90,89,93,94,91,93,91,90,98,99,96,98,96,95,99,100,97,99,97,96,101,102,99,101,99,98,102,103,100,102,100,99,104,105,102,104,102,101,105,106,103,105,103,102,107,108,105,107,105,104,108,109,106,108,106,105,113,114,111,113,111,110,114,115,112,114,112,111,116,117,114,116,114,113,117,118,115,117,115,114,119,120,117,119,117,116,120,121,118,120,118,117,122,123,120,122,120,119,123,124,121,123,121,120]},{\"vertices\":[[0.0431,0,-0.016,14,0,0,0.9,-1,0.9374,0,-0.3482],[-0.0276,0.0359,-0.0082,14,0.3333,0,0.9,-1,-0.5997,0.7801,-0.1784],[-0.0155,-0.0359,0.0242,14,0.6667,0,0.9,-1,-0.3377,-0.7801,0.5267],[0.0431,0,-0.016,14,1,0,0.9,-1,0.9374,0,-0.3482],[0.1363,0.241,0.5419,14,0,0.5,0.9,-1,0.9806,0,0.196],[0.0992,0.2628,0.5286,14,0.3333,0.5,0.9,-1,-0.4474,0.8379,-0.3127],[0.0969,0.2192,0.5398,14,0.6667,0.5,0.9,-1,-0.5332,-0.8379,0.1167],[0.1363,0.241,0.5419,14,1,0.5,0.9,-1,0.9806,0,0.196],[0.2851,0.19,1.0169,14,0,1,0.9,-1,0.8574,0,-0.5146],[0.278,0.195,1.0225,14,0.3333,1,0.9,-1,-0.3294,0.8442,0.4229],[0.2768,0.185,1.0205,14,0.6667,1,0.9,-1,-0.5281,-0.8442,0.0917],[0.2851,0.19,1.0169,14,1,1,0.9,-1,0.8574,0,-0.5146],[-0.0531,0.1581,0.0569,11,0.23,0.07,0.7117,0.266,-0.0238,0.9715,-0.236],[0.1505,0.0281,0.4743,11,0.77,0.07,0.7117,0.266,0.33,0.7842,0.5255],[-0.499,0.1949,0.0928,11,0.005,0.56,0.8636,0.3836,-0.2832,0.9463,-0.1562],[-0.1257,-0.0435,0.8581,11,0.995,0.56,0.8636,0.3836,0.1744,0.7142,0.6779],[-0.7533,-0.0407,0.3858,11,0.205,0.98,0.9938,0.4844,-0.5463,0.8358,-0.054],[-0.5308,-0.1827,0.8419,11,0.795,0.98,0.9938,0.4844,0.01,0.607,0.7946],[0.1174,0.1031,0.6913,12,0.23,0.07,0.723,0.3042,-0.1488,0.7934,0.5903],[0.2514,0.2295,0.2241,12,0.77,0.07,0.723,0.3042,0.0897,0.9701,-0.2255],[0.4555,-0.0556,0.9877,12,0.005,0.56,0.8749,0.4218,0.1511,0.6863,0.7115],[0.7011,0.176,0.1312,12,0.995,0.56,0.8749,0.4218,0.4854,0.864,-0.1339],[0.8249,-0.3218,0.9643,12,0.205,0.98,1.0051,0.5226,0.3956,0.5303,0.7499],[0.9713,-0.1837,0.4538,12,0.795,0.98,1.0051,0.5226,0.7589,0.6502,-0.0358],[-0.1613,0.2622,0.6008,10,0.23,0.07,0.6893,0.453,-0.2534,0.9391,-0.232],[0.2924,0.1828,0.8733,10,0.77,0.07,0.6893,0.453,0.5012,0.8341,0.2304],[-0.5936,0.2187,0.8497,10,0.005,0.56,0.8412,0.5706,-0.4986,0.8612,0.0983],[0.238,0.0731,1.3494,10,0.995,0.56,0.8412,0.5706,0.3604,0.7453,0.5609],[-0.6546,-0.1196,1.2492,10,0.205,0.98,0.9714,0.6714,-0.6458,0.6605,0.383],[-0.159,-0.2063,1.547,10,0.795,0.98,0.9714,0.6714,0.1926,0.5794,0.792],[-0.0274,0.125,1.0129,13,0.23,0.07,0.7447,0.5078,-0.5498,0.7707,0.3221],[0.3976,0.2805,0.7773,13,0.77,0.07,0.7447,0.5078,0.1719,0.9824,-0.0732],[-0.0358,-0.0331,1.4825,13,0.005,0.56,0.8966,0.6254,-0.4469,0.6715,0.591],[0.7435,0.2521,1.0506,13,0.995,0.56,0.8966,0.6254,0.374,0.8933,0.2493],[0.3024,-0.2616,1.6936,13,0.205,0.98,1.0268,0.7262,-0.3208,0.5313,0.7841],[0.7669,-0.0917,1.4362,13,0.795,0.98,1.0268,0.7262,0.5085,0.6938,0.51],[0.0938,0.1551,1.0102,2,0.23,0.07,0.6688,0.612,-0.5302,0.843,-0.0907],[0.4047,0.1959,1.0483,2,0.77,0.07,0.6688,0.612,0.3546,0.9349,0.0151],[-0.0841,0.0889,1.3092,2,0.005,0.56,0.8207,0.7296,-0.6184,0.755,0.2179],[0.4858,0.1636,1.3792,2,0.995,0.56,0.8207,0.7296,0.3524,0.8567,0.3767],[0.032,-0.1134,1.5985,2,0.205,0.98,0.9509,0.8304,-0.6393,0.6006,0.4802],[0.3717,-0.0689,1.6402,2,0.795,0.98,0.9509,0.8304,0.3068,0.6778,0.6682]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38]}],[{\"vertices\":[[0.0393,0,0.024,14,0,0,0.9,-1,0.8537,0,0.5207],[-0.0146,0.0386,-0.0202,14,0.3333,0,0.9,-1,-0.3175,0.8402,-0.4396],[-0.0247,-0.0386,-0.0037,14,0.6667,0,0.9,-1,-0.5362,-0.8402,-0.0811],[0.0393,0,0.024,14,1,0,0.9,-1,0.8537,0,0.5207],[-0.1849,0.0964,0.3384,14,0,0.2,0.9,-1,0.903,0,0.4297],[-0.2329,0.1283,0.3067,14,0.3333,0.2,0.9,-1,-0.3602,0.8395,-0.4068],[-0.2398,0.0645,0.3212,14,0.6667,0.2,0.9,-1,-0.5428,-0.8395,-0.0229],[-0.1849,0.0964,0.3384,14,1,0.2,0.9,-1,0.903,0,0.4297],[-0.1742,0.2048,0.7202,14,0,0.4,0.9,-1,0.9711,0,-0.2386],[-0.2193,0.2301,0.7253,14,0.3333,0.4,0.9,-1,-0.5316,0.8442,-0.0682],[-0.2165,0.1795,0.7365,14,0.6667,0.4,0.9,-1,-0.4395,-0.8442,0.3067],[-0.1742,0.2048,0.7202,14,1,0.4,0.9,-1,0.9711,0,-0.2386],[-0.3025,0.2303,1.1608,14,0,0.6,0.9,-1,0.7539,0,0.657],[-0.3287,0.2492,1.1407,14,0.3333,0.6,0.9,-1,-0.4353,0.8615,-0.2615],[-0.3261,0.2113,1.1377,14,0.6667,0.6,0.9,-1,-0.3186,-0.8615,-0.3954],[-0.3025,0.2303,1.1608,14,1,0.6,0.9,-1,0.7539,0,0.657],[-0.5051,0.1704,1.4854,14,0,0.8,0.9,-1,0.9856,0,-0.1689],[-0.5254,0.1824,1.491,14,0.3333,0.8,0.9,-1,-0.4679,0.8534,0.2296],[-0.5261,0.1585,1.4869,14,0.6667,0.8,0.9,-1,-0.5177,-0.8534,-0.0607],[-0.5051,0.1704,1.4854,14,1,0.8,0.9,-1,0.9856,0,-0.1689],[-0.4243,0.13,1.6981,14,0,1,0.9,-1,0.9486,0,-0.3164],[-0.4326,0.1351,1.7018,14,0.3333,1,0.9,-1,-0.4269,0.853,0.3004],[-0.4331,0.1249,1.7001,14,0.6667,1,0.9,-1,-0.5217,-0.853,0.0161],[-0.4243,0.13,1.6981,14,1,1,0.9,-1,0.9486,0,-0.3164],[-0.1752,0.0952,0.3855,10,0.36,0.03,0.6993,0.2388,-0.1959,0.9709,0.1378],[-0.1407,0.0895,0.2469,10,0.5,0.03,0.6993,0.2388,-0.076,0.9429,-0.3242],[-0.1061,0.0038,0.1083,10,0.64,0.03,0.6993,0.2388,0.0311,0.7693,-0.6381],[0.0662,0.2193,0.7318,10,0.07,0.33,0.7923,0.3108,-0.059,0.9787,0.1964],[0.1723,0.2017,0.3063,10,0.5,0.33,0.7923,0.3108,0.0713,0.9431,-0.3248],[0.2784,-0.0614,-0.1193,10,0.93,0.33,0.7923,0.3108,0.1561,0.738,-0.6565],[0.3833,0.1706,0.8621,10,0,0.65,0.8915,0.3876,0.1283,0.9546,0.2688],[0.5067,0.1502,0.3672,10,0.5,0.65,0.8915,0.3876,0.2649,0.9115,-0.3147],[0.63,-0.1558,-0.1276,10,1,0.65,0.8915,0.3876,0.3052,0.6828,-0.6638],[0.5904,0.0488,0.8637,10,0.055,0.84,0.9504,0.4332,0.2563,0.9145,0.3129],[0.7002,0.0307,0.4233,10,0.5,0.84,0.9504,0.4332,0.3927,0.8691,-0.3006],[0.81,-0.2417,-0.0171,10,0.945,0.84,0.9504,0.4332,0.3976,0.6379,-0.6595],[0.8087,-0.0917,0.6457,10,0.335,0.99,0.9969,0.4692,0.3614,0.866,0.3456],[0.8494,-0.0984,0.4824,10,0.5,0.99,0.9969,0.4692,0.4952,0.8209,-0.2845],[0.8901,-0.1994,0.3191,10,0.665,0.99,0.9969,0.4692,0.4703,0.596,-0.6509],[-0.2921,0.0419,0.2814,13,0.36,0.03,0.7106,0.2782,0.0517,0.7356,-0.6755],[-0.2757,0.1346,0.4148,13,0.5,0.03,0.7106,0.2782,0.1201,0.9148,-0.3856],[-0.2593,0.1521,0.5482,13,0.64,0.03,0.7106,0.2782,0.1883,0.9793,0.0737],[-0.583,-0.07,0.0539,13,0.07,0.33,0.8036,0.3502,-0.1353,0.7016,-0.6996],[-0.5327,0.2148,0.4637,13,0.5,0.33,0.8036,0.3502,-0.1132,0.9095,-0.3999],[-0.4824,0.2685,0.8734,13,0.93,0.33,0.8036,0.3502,-0.0555,0.9916,0.1169],[-0.8688,-0.2076,0.0102,13,0,0.65,0.9028,0.427,-0.349,0.6285,-0.6951],[-0.8103,0.1236,0.4866,13,0.5,0.65,0.9028,0.427,-0.3967,0.8325,-0.3868],[-0.7518,0.186,0.963,13,1,0.65,0.9028,0.427,-0.3648,0.9169,0.1618],[-1.0298,-0.316,0.0558,13,0.055,0.84,0.9617,0.4726,-0.4701,0.5686,-0.6751],[-0.9777,-0.0213,0.4798,13,0.5,0.84,0.9617,0.4726,-0.5547,0.7491,-0.3622],[-0.9257,0.0343,0.9039,13,0.945,0.84,0.9617,0.4726,-0.5383,0.823,0.1814],[-1.1297,-0.2827,0.3126,13,0.335,0.99,1.0082,0.5086,-0.5574,0.5152,-0.6511],[-1.1104,-0.1734,0.4698,13,0.5,0.99,1.0082,0.5086,-0.6621,0.67,-0.3357],[-1.0911,-0.1528,0.627,13,0.665,0.99,1.0082,0.5086,-0.6544,0.7315,0.1914],[-0.2926,0.1212,0.8466,11,0.36,0.03,0.6769,0.3006,-0.4387,0.7863,0.435],[-0.1819,0.2137,0.7278,11,0.5,0.03,0.6769,0.3006,-0.2082,0.9614,0.1799],[-0.0711,0.2154,0.6091,11,0.64,0.03,0.6769,0.3006,0.1219,0.977,-0.1748],[-0.2641,-0.0012,1.3307,11,0.07,0.33,0.7699,0.3726,-0.3542,0.7442,0.5663],[0.0761,0.2832,0.9659,11,0.5,0.33,0.7699,0.3726,-0.0873,0.9402,0.3292],[0.4162,0.2881,0.6011,11,0.93,0.33,0.7699,0.3726,0.2782,0.9587,-0.0582],[-0.0724,-0.1787,1.6741,11,0,0.65,0.8691,0.4494,-0.2433,0.67,0.7014],[0.3231,0.1519,1.2499,11,0.5,0.65,0.8691,0.4494,0.067,0.8652,0.497],[0.7187,0.1577,0.8257,11,1,0.65,0.8691,0.4494,0.4581,0.8843,0.0902],[0.1154,-0.3263,1.7986,11,0.055,0.84,0.928,0.495,-0.1705,0.6122,0.7721],[0.4675,-0.0321,1.4211,11,0.5,0.84,0.928,0.495,0.1625,0.7922,0.5883],[0.8195,-0.0269,1.0435,11,0.945,0.84,0.928,0.495,0.5578,0.8099,0.1814],[0.4585,-0.329,1.6881,11,0.335,0.99,0.9745,0.531,-0.1116,0.5609,0.8203],[0.589,-0.2199,1.5481,11,0.5,0.99,0.9745,0.531,0.2348,0.7223,0.6505],[0.7196,-0.218,1.4081,11,0.665,0.99,0.9745,0.531,0.6267,0.7381,0.2499],[-0.2829,0.2707,0.8438,12,0.36,0.03,0.7323,0.4218,0.0819,0.9809,-0.1763],[-0.2226,0.2564,0.9733,12,0.5,0.03,0.7323,0.4218,0.2737,0.9276,0.2541],[-0.1622,0.1622,1.1027,12,0.64,0.03,0.7323,0.4218,0.379,0.7483,0.5444],[-0.6786,0.4001,0.6838,12,0.07,0.33,0.8253,0.4938,-0.0608,0.9899,-0.128],[-0.4933,0.3562,1.0813,12,0.5,0.33,0.8253,0.4938,0.1623,0.9225,0.3503],[-0.3079,0.0667,1.4788,12,0.93,0.33,0.8253,0.4938,0.2952,0.7141,0.6348],[-1.0009,0.357,0.7272,12,0,0.65,0.9245,0.5706,-0.2521,0.966,-0.058],[-0.7854,0.306,1.1894,12,0.5,0.65,0.9245,0.5706,0.0107,0.8852,0.4651],[-0.5698,-0.0306,1.6516,12,1,0.65,0.9245,0.5706,0.1873,0.6572,0.7301],[-1.1428,0.2401,0.859,12,0.055,0.84,0.9834,0.6162,-0.3797,0.9251,-0.0074],[-0.951,0.1947,1.2703,12,0.5,0.84,0.9834,0.6162,-0.0931,0.8406,0.5335],[-0.7591,-0.1048,1.6817,12,0.945,0.84,0.9834,0.6162,0.1157,0.6123,0.7821],[-1.1462,0.092,1.1958,12,0.335,0.99,1.0299,0.6522,-0.4822,0.8753,0.0357],[-1.0751,0.0752,1.3484,12,0.5,0.99,1.0299,0.6522,-0.1791,0.7919,0.5838],[-1.004,-0.0359,1.5009,12,0.665,0.99,1.0299,0.6522,0.0563,0.5712,0.8189],[-0.4512,0.1326,1.3991,10,0.36,0.03,0.6564,0.4214,-0.3291,0.7675,0.5501],[-0.3789,0.2281,1.2631,10,0.5,0.03,0.6564,0.4214,-0.1837,0.9478,0.2605],[-0.3066,0.2374,1.1271,10,0.64,0.03,0.6564,0.4214,0.0405,0.9855,-0.1647],[-0.3141,-0.0149,1.857,10,0.07,0.33,0.7494,0.4934,-0.1564,0.718,0.6782],[-0.092,0.2783,1.4393,10,0.5,0.33,0.7494,0.4934,0.0418,0.9116,0.4089],[0.13,0.3067,1.0217,10,0.93,0.33,0.7494,0.4934,0.2954,0.9543,-0.0453],[-0.0303,-0.2479,2.0866,10,0,0.65,0.8486,0.5702,0.0451,0.6217,0.782],[0.2279,0.0931,1.601,10,0.5,0.65,0.8486,0.5702,0.2958,0.7871,0.5412],[0.4862,0.1261,1.1154,10,1,0.65,0.8486,0.5702,0.5592,0.8234,0.0965],[0.1998,-0.4425,2.1072,10,0.055,0.84,0.9075,0.6158,0.1595,0.5494,0.8202],[0.4296,-0.139,1.675,10,0.5,0.84,0.9075,0.6158,0.426,0.6837,0.5926],[0.6594,-0.1097,1.2428,10,0.945,0.84,0.9075,0.6158,0.6808,0.7121,0.1714],[0.5072,-0.4863,1.887,10,0.335,0.99,0.954,0.6518,0.2419,0.4891,0.838],[0.5924,-0.3738,1.7267,10,0.5,0.99,0.954,0.6518,0.5109,0.5973,0.6182],[0.6776,-0.3629,1.5665,10,0.665,0.99,0.954,0.6518,0.7533,0.6194,0.2209],[-0.649,0.187,1.3777,11,0.36,0.03,0.7513,0.5184,-0.165,0.9598,-0.227],[-0.5375,0.1937,1.4529,11,0.5,0.03,0.7513,0.5184,0.2359,0.9709,0.0421],[-0.4261,0.1251,1.5281,11,0.64,0.03,0.7513,0.5184,0.5307,0.8065,0.2607],[-1.0443,0.2512,1.4585,11,0.07,0.33,0.8443,0.5904,-0.2905,0.9522,-0.0944],[-0.7021,0.2718,1.6893,11,0.5,0.33,0.8443,0.5904,0.1551,0.9658,0.2076],[-0.3599,0.0613,1.9201,11,0.93,0.33,0.8443,0.5904,0.4843,0.7733,0.4091],[-1.2461,0.1647,1.6929,11,0,0.65,0.9435,0.6672,-0.4374,0.8956,0.0805],[-0.8481,0.1887,1.9613,11,0.5,0.65,0.9435,0.6672,0.0429,0.9107,0.4108],[-0.4502,-0.0561,2.2298,11,1,0.65,0.9435,0.6672,0.4121,0.7072,0.5745],[-1.284,0.0318,1.8873,11,0.055,0.84,1.0024,0.7128,-0.5205,0.8318,0.1926],[-0.9299,0.0532,2.1262,11,0.5,0.84,1.0024,0.7128,-0.0321,0.8464,0.5316],[-0.5757,-0.1647,2.3651,11,0.945,0.84,1.0024,0.7128,0.3586,0.652,0.668],[-1.1319,-0.0961,2.1637,11,0.335,0.99,1.0489,0.7488,-0.5784,0.7664,0.2794],[-1.0006,-0.0882,2.2522,11,0.5,0.99,1.0489,0.7488,-0.0918,0.7797,0.6193],[-0.8693,-0.169,2.3408,11,0.665,0.99,1.0489,0.7488,0.3121,0.6011,0.7357],[-0.5881,0.0817,1.6741,13,0.36,0.03,0.6392,0.573,-0.6111,0.7894,0.059],[-0.4585,0.1554,1.6512,13,0.5,0.03,0.6392,0.573,-0.2707,0.9626,-0.0118],[-0.3289,0.1554,1.6284,13,0.64,0.03,0.6392,0.573,0.2062,0.9737,-0.0965],[-0.7991,-0.0296,1.9702,13,0.07,0.33,0.7322,0.645,-0.6052,0.7423,0.2875],[-0.401,0.1967,1.9,13,0.5,0.33,0.7322,0.645,-0.2441,0.9315,0.2698],[-0.003,0.1967,1.8298,13,0.93,0.33,0.7322,0.645,0.2749,0.9442,0.1814],[-0.7906,-0.2069,2.2449,13,0,0.65,0.8314,0.7218,-0.5595,0.6417,0.5246],[-0.3278,0.0563,2.1633,13,0.5,0.65,0.8314,0.7218,-0.1892,0.8024,0.566],[0.1351,0.0563,2.0817,13,1,0.65,0.8314,0.7218,0.3256,0.8132,0.4823],[-0.7108,-0.3557,2.3948,13,0.055,0.84,0.8903,0.7674,-0.5164,0.5647,0.6438],[-0.2989,-0.1215,2.3222,13,0.5,0.84,0.8903,0.7674,-0.1498,0.6933,0.7049],[0.113,-0.1215,2.2496,13,0.945,0.84,0.8903,0.7674,0.3384,0.7016,0.627],[-0.4431,-0.3887,2.4771,13,0.335,0.99,0.9368,0.8034,-0.4776,0.5005,0.7221],[-0.2903,-0.3018,2.4502,13,0.5,0.99,0.9368,0.8034,-0.119,0.6026,0.7891],[-0.1376,-0.3018,2.4232,13,0.665,0.99,0.9368,0.8034,0.3406,0.6091,0.7162],[-0.3075,0.1555,0.6335,3,0.36,0.01,0.76,0.4488,-0.4419,0.8095,-0.3866],[-0.2273,0.1879,0.6462,3,0.5,0.01,0.76,0.4488,-0.0511,0.9273,-0.3708],[-0.1471,0.1749,0.6589,3,0.64,0.01,0.76,0.4488,0.3831,0.8792,-0.2832],[-0.5133,0.2047,0.7965,3,0.035,0.29,0.8468,0.516,-0.4981,0.7981,-0.339],[-0.2469,0.3126,0.8387,3,0.5,0.29,0.8468,0.516,-0.0738,0.9447,-0.3195],[0.0194,0.2694,0.8809,3,0.965,0.29,0.8468,0.516,0.4131,0.8831,-0.2224],[-0.566,0.2494,1.0117,3,0,0.61,0.946,0.5928,-0.5718,0.7749,-0.2694],[-0.2795,0.3654,1.0571,3,0.5,0.61,0.946,0.5928,-0.1078,0.9648,-0.2397],[0.0069,0.319,1.1025,3,1,0.61,0.946,0.5928,0.4536,0.8815,-0.1316],[-0.5214,0.2564,1.1725,3,0.145,0.83,1.0142,0.6456,-0.628,0.7494,-0.2099],[-0.318,0.3388,1.2047,3,0.5,0.83,1.0142,0.6456,-0.1379,0.9765,-0.1657],[-0.1147,0.3058,1.2369,3,0.855,0.83,1.0142,0.6456,0.485,0.873,-0.0518],[-0.3982,0.2776,1.3038,3,0.42,0.99,1.0638,0.684,-0.6708,0.7243,-0.1597],[-0.3524,0.2961,1.311,3,0.5,0.99,1.0638,0.684,-0.1641,0.9815,-0.0984],[-0.3066,0.2887,1.3183,3,0.58,0.99,1.0638,0.684,0.5092,0.8605,0.0172],[-0.3478,0.2005,1.1361,1,0.36,0.01,0.6207,0.6118,-0.6664,0.7313,-0.1454],[-0.2824,0.2404,1.111,1,0.5,0.01,0.6207,0.6118,-0.3861,0.8632,-0.3254],[-0.2171,0.2411,1.0859,1,0.64,0.01,0.6207,0.6118,0.0145,0.8743,-0.4852],[-0.4369,0.2313,1.3443,1,0.035,0.29,0.7075,0.679,-0.6933,0.7171,-0.0714],[-0.2199,0.3639,1.261,1,0.5,0.29,0.7075,0.679,-0.3967,0.8798,-0.2619],[-0.0028,0.3662,1.1777,1,0.965,0.29,0.7075,0.679,0.0582,0.8944,-0.4434],[-0.3987,0.2815,1.5284,1,0,0.61,0.8067,0.7558,-0.7232,0.69,0.0312],[-0.1653,0.424,1.4388,1,0.5,0.61,0.8067,0.7558,-0.4094,0.8976,-0.1634],[0.0681,0.4265,1.3492,1,1,0.61,0.8067,0.7558,0.1248,0.9182,-0.3759],[-0.3,0.3079,1.6272,1,0.145,0.83,0.8749,0.8086,-0.7409,0.6619,0.114],[-0.1343,0.4091,1.5636,1,0.5,0.83,0.8749,0.8086,-0.4173,0.9058,-0.073],[0.0314,0.4108,1.5,1,0.855,0.83,0.8749,0.8086,0.1846,0.9323,-0.3109],[-0.1464,0.3541,1.6677,1,0.42,0.99,0.9245,0.847,-0.7509,0.6353,0.1805],[-0.109,0.3769,1.6533,1,0.5,0.99,0.9245,0.847,-0.4214,0.9068,0.0079],[-0.0717,0.3773,1.639,1,0.58,0.99,0.9245,0.847,0.2372,0.9387,-0.2503],[-0.5311,0.1666,1.6149,6,0.36,0.01,0.7696,0.6116,-0.2651,0.9642,0.0116],[-0.494,0.1617,1.5556,6,0.5,0.01,0.7696,0.6116,-0.0107,0.9254,-0.3788],[-0.4569,0.1176,1.4962,6,0.64,0.01,0.7696,0.6116,0.1901,0.7552,-0.6274],[-0.4936,0.2388,1.8349,6,0.035,0.29,0.8564,0.6788,-0.1174,0.9848,0.128],[-0.3704,0.2225,1.6378,6,0.5,0.29,0.8564,0.6788,0.1624,0.9346,-0.3166],[-0.2472,0.076,1.4406,6,0.965,0.29,0.8564,0.6788,0.3412,0.7313,-0.5905],[-0.3672,0.2153,1.9528,6,0,0.61,0.9556,0.7556,0.1028,0.9522,0.2876],[-0.2347,0.1978,1.7408,6,0.5,0.61,0.9556,0.7556,0.3967,0.8935,-0.2106],[-0.1023,0.0403,1.5288,6,1,0.61,0.9556,0.7556,0.5251,0.6732,-0.5207],[-0.2321,0.1291,1.9566,6,0.145,0.83,1.0238,0.8084,0.2695,0.8772,0.3974],[-0.1381,0.1167,1.8061,6,0.5,0.83,1.0238,0.8084,0.5589,0.8206,-0.1192],[-0.044,0.0049,1.6556,6,0.855,0.83,1.0238,0.8084,0.6461,0.6125,-0.4554],[-0.0844,0.0346,1.8802,6,0.42,0.99,1.0734,0.8468,0.3846,0.7964,0.4667],[-0.0632,0.0318,1.8462,6,0.5,0.99,1.0734,0.8468,0.6641,0.746,-0.0489],[-0.042,0.0066,1.8123,6,0.58,0.99,1.0734,0.8468,0.7255,0.5592,-0.4011]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,12,13,16,13,17,16,13,14,17,14,18,17,14,15,18,15,19,18,16,17,20,17,21,20,17,18,21,18,22,21,18,19,22,19,23,22,27,28,25,27,25,24,28,29,26,28,26,25,30,31,28,30,28,27,31,32,29,31,29,28,33,34,31,33,31,30,34,35,32,34,32,31,36,37,34,36,34,33,37,38,35,37,35,34,42,43,40,42,40,39,43,44,41,43,41,40,45,46,43,45,43,42,46,47,44,46,44,43,48,49,46,48,46,45,49,50,47,49,47,46,51,52,49,51,49,48,52,53,50,52,50,49,57,58,55,57,55,54,58,59,56,58,56,55,60,61,58,60,58,57,61,62,59,61,59,58,63,64,61,63,61,60,64,65,62,64,62,61,66,67,64,66,64,63,67,68,65,67,65,64,72,73,70,72,70,69,73,74,71,73,71,70,75,76,73,75,73,72,76,77,74,76,74,73,78,79,76,78,76,75,79,80,77,79,77,76,81,82,79,81,79,78,82,83,80,82,80,79,87,88,85,87,85,84,88,89,86,88,86,85,90,91,88,90,88,87,91,92,89,91,89,88,93,94,91,93,91,90,94,95,92,94,92,91,96,97,94,96,94,93,97,98,95,97,95,94,102,103,100,102,100,99,103,104,101,103,101,100,105,106,103,105,103,102,106,107,104,106,104,103,108,109,106,108,106,105,109,110,107,109,107,106,111,112,109,111,109,108,112,113,110,112,110,109,117,118,115,117,115,114,118,119,116,118,116,115,120,121,118,120,118,117,121,122,119,121,119,118,123,124,121,123,121,120,124,125,122,124,122,121,126,127,124,126,124,123,127,128,125,127,125,124,132,133,130,132,130,129,133,134,131,133,131,130,135,136,133,135,133,132,136,137,134,136,134,133,138,139,136,138,136,135,139,140,137,139,137,136,141,142,139,141,139,138,142,143,140,142,140,139,147,148,145,147,145,144,148,149,146,148,146,145,150,151,148,150,148,147,151,152,149,151,149,148,153,154,151,153,151,150,154,155,152,154,152,151,156,157,154,156,154,153,157,158,155,157,155,154,162,163,160,162,160,159,163,164,161,163,161,160,165,166,163,165,163,162,166,167,164,166,164,163,168,169,166,168,166,165,169,170,167,169,167,166,171,172,169,171,169,168,172,173,170,172,170,169]},{\"vertices\":[[0.0393,0,0.024,14,0,0,0.9,-1,0.8537,0,0.5207],[-0.0146,0.0386,-0.0202,14,0.3333,0,0.9,-1,-0.3175,0.8402,-0.4396],[-0.0247,-0.0386,-0.0037,14,0.6667,0,0.9,-1,-0.5362,-0.8402,-0.0811],[0.0393,0,0.024,14,1,0,0.9,-1,0.8537,0,0.5207],[-0.1648,0.24,0.9463,14,0,0.5,0.9,-1,0.9705,0,0.2412],[-0.2023,0.2625,0.9355,14,0.3333,0.5,0.9,-1,-0.4719,0.8643,-0.1743],[-0.203,0.2175,0.9383,14,0.6667,0.5,0.9,-1,-0.4986,-0.8643,-0.0669],[-0.1648,0.24,0.9463,14,1,0.5,0.9,-1,0.9705,0,0.2412],[-0.4243,0.13,1.6981,14,0,1,0.9,-1,0.9486,0,-0.3164],[-0.4326,0.1351,1.7018,14,0.3333,1,0.9,-1,-0.4269,0.853,0.3004],[-0.4331,0.1249,1.7001,14,0.6667,1,0.9,-1,-0.5217,-0.853,0.0161],[-0.4243,0.13,1.6981,14,1,1,0.9,-1,0.9486,0,-0.3164],[-0.166,0.122,0.5236,10,0.23,0.07,0.7117,0.2484,-0.1797,0.973,0.1449],[-0.0327,-0.0542,-0.0108,10,0.77,0.07,0.7117,0.2484,0.0468,0.7661,-0.641],[0.2912,0.2049,0.8371,10,0.005,0.56,0.8636,0.366,0.0714,0.9662,0.2478],[0.5355,-0.1182,-0.1427,10,0.995,0.56,0.8636,0.366,0.262,0.7009,-0.6634],[0.7667,-0.0771,0.77,10,0.205,0.98,0.9938,0.4668,0.3544,0.8697,0.3435],[0.9123,-0.2697,0.1861,10,0.795,0.98,0.9938,0.4668,0.4655,0.5989,-0.6516],[-0.3415,-0.0262,0.1642,13,0.23,0.07,0.723,0.2878,0.0283,0.7328,-0.6799],[-0.2784,0.1863,0.6787,13,0.77,0.07,0.723,0.2878,0.1598,0.984,0.0791],[-0.7896,-0.1584,0.0132,13,0.005,0.56,0.8749,0.4054,-0.2891,0.6529,-0.7001],[-0.6738,0.2313,0.9565,13,0.995,0.56,0.8749,0.4054,-0.2769,0.9491,0.1502],[-1.1361,-0.3579,0.1893,13,0.205,0.98,1.0051,0.5062,-0.5519,0.5189,-0.6529],[-1.0671,-0.1257,0.7515,13,0.795,0.98,1.0051,0.5062,-0.6474,0.7379,0.1909],[-0.3597,0.0526,0.9872,11,0.23,0.07,0.6893,0.3102,-0.4287,0.7821,0.4523],[0.0675,0.2342,0.529,11,0.77,0.07,0.6893,0.3102,0.1413,0.9768,-0.1608],[-0.1361,-0.1146,1.588,11,0.005,0.56,0.8412,0.4278,-0.2763,0.6939,0.6649],[0.6471,0.2184,0.7481,11,0.995,0.56,0.8412,0.4278,0.4079,0.9118,0.047],[0.3472,-0.4015,1.7902,11,0.205,0.98,0.9714,0.5286,-0.1156,0.5644,0.8173],[0.814,-0.2031,1.2897,11,0.795,0.98,0.9714,0.5286,0.6224,0.7432,0.2455],[-0.3743,0.3033,0.7397,12,0.23,0.07,0.7447,0.4314,0.0649,0.9832,-0.1707],[-0.1415,0.094,1.2389,12,0.77,0.07,0.7447,0.4314,0.3688,0.7447,0.5563],[-0.9176,0.3889,0.6992,12,0.005,0.56,0.8966,0.549,-0.1946,0.9776,-0.0797],[-0.4908,0.0052,1.6144,12,0.995,0.56,0.8966,0.549,0.2195,0.6755,0.7039],[-1.1942,0.1139,1.0701,12,0.205,0.98,1.0268,0.6498,-0.4755,0.8791,0.0328],[-0.9398,-0.1148,1.6155,12,0.795,0.98,1.0268,0.6498,0.0603,0.5741,0.8166],[-0.48,0.0606,1.5487,10,0.23,0.07,0.6688,0.431,-0.3079,0.7632,0.568],[-0.2011,0.2626,1.0242,10,0.77,0.07,0.6688,0.431,0.0725,0.9859,-0.1505],[-0.1202,-0.1652,2.0411,10,0.005,0.56,0.8207,0.5486,-0.0115,0.6527,0.7575],[0.391,0.2051,1.0795,10,0.995,0.56,0.8207,0.5486,0.4907,0.8694,0.0575],[0.4292,-0.5582,2.0098,10,0.205,0.98,0.9509,0.6494,0.2367,0.4931,0.8371],[0.7338,-0.3376,1.4368,10,0.795,0.98,0.9509,0.6494,0.7491,0.6256,0.2178],[-0.7756,0.1977,1.3386,11,0.23,0.07,0.7637,0.528,-0.1806,0.9606,-0.2113],[-0.3459,0.0784,1.6285,11,0.77,0.07,0.7637,0.528,0.5256,0.8035,0.2797],[-1.2034,0.2076,1.6175,11,0.005,0.56,0.9156,0.6456,-0.396,0.9178,0.0286],[-0.4155,-0.0109,2.149,11,0.995,0.56,0.9156,0.6456,0.4348,0.7293,0.5283],[-1.2304,-0.0922,2.0857,11,0.205,0.98,1.0458,0.7464,-0.5749,0.7711,0.2738],[-0.7608,-0.2225,2.4024,11,0.795,0.98,1.0458,0.7464,0.3153,0.6046,0.7314],[-0.7025,0.0265,1.7288,13,0.23,0.07,0.6516,0.5826,-0.6122,0.7858,0.0883],[-0.2027,0.1686,1.6406,13,0.77,0.07,0.6516,0.5826,0.2157,0.9745,-0.0624],[-0.805,-0.1438,2.1698,13,0.005,0.56,0.8035,0.7002,-0.5763,0.6746,0.4614],[0.1114,0.1168,2.0082,13,0.995,0.56,0.8035,0.7002,0.315,0.8594,0.4028],[-0.5636,-0.4442,2.4897,13,0.205,0.98,0.9337,0.801,-0.4802,0.5048,0.7173],[-0.0174,-0.2889,2.3934,13,0.795,0.98,0.9337,0.801,0.3406,0.6152,0.711],[-0.5384,0.1891,1.6866,6,0.23,0.07,0.7882,0.626,-0.2372,0.9709,0.0342],[-0.3953,0.0946,1.4576,6,0.77,0.07,0.7882,0.626,0.2211,0.7518,-0.6212],[-0.3872,0.2265,1.9347,6,0.005,0.56,0.9401,0.7436,0.0656,0.9629,0.2618],[-0.1249,0.0532,1.5149,6,0.995,0.56,0.9401,0.7436,0.4964,0.6847,-0.5336],[-0.1461,0.0479,1.969,6,0.205,0.98,1.0703,0.8444,0.3778,0.802,0.4628],[0.0102,-0.0553,1.7189,6,0.795,0.98,1.0703,0.8444,0.7208,0.5627,-0.4046]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38,44,45,43,44,43,42,46,47,45,46,45,44,50,51,49,50,49,48,52,53,51,52,51,50,56,57,55,56,55,54,58,59,57,58,57,56]}],[{\"vertices\":[[0.0411,0,-0.0206,14,0,0,0.9,-1,0.8944,0,-0.4473],[-0.0317,0.0312,-0.0119,14,0.3333,0,0.9,-1,-0.6883,0.6779,-0.2584],[-0.0095,-0.0312,0.0325,14,0.6667,0,0.9,-1,-0.2061,-0.6779,0.7057],[0.0411,0,-0.0206,14,1,0,0.9,-1,0.8944,0,-0.4473],[0.1953,0.2496,0.2557,14,0,0.25,0.9,-1,0.9287,0,-0.3707],[0.138,0.274,0.2578,14,0.3333,0.25,0.9,-1,-0.6634,0.6796,-0.3132],[0.1523,0.2251,0.2937,14,0.6667,0.25,0.9,-1,-0.2654,-0.6796,0.684],[0.1953,0.2496,0.2557,14,1,0.25,0.9,-1,0.9287,0,-0.3707],[0.1243,0.4203,0.5345,14,0,0.5,0.9,-1,0.8147,0,0.5799],[0.0978,0.4409,0.5045,14,0.3333,0.5,0.9,-1,-0.2047,0.7924,-0.5746],[0.0873,0.3997,0.5193,14,0.6667,0.5,0.9,-1,-0.6099,-0.7924,-0.0054],[0.1243,0.4203,0.5345,14,1,0.5,0.9,-1,0.8147,0,0.5799],[0.0415,0.5081,0.7886,14,0,0.75,0.9,-1,0.9848,0,-0.1736],[0.0177,0.5219,0.7914,14,0.3333,0.75,0.9,-1,-0.5078,0.8615,-0.0007],[0.0181,0.4944,0.7942,14,0.6667,0.75,0.9,-1,-0.477,-0.8615,0.1743],[0.0415,0.5081,0.7886,14,1,0.75,0.9,-1,0.9848,0,-0.1736],[0.1258,0.52,1.1186,14,0,1,0.9,-1,0.974,0,-0.2266],[0.117,0.5252,1.1203,14,0.3333,1,0.9,-1,-0.5003,0.864,0.0562],[0.1172,0.5148,1.121,14,0.6667,1,0.9,-1,-0.4737,-0.864,0.1704],[0.1258,0.52,1.1186,14,1,1,0.9,-1,0.974,0,-0.2266],[0.0658,0.2891,0.124,10,0.36,0.03,0.6993,0.1962,0.0042,1,-0.0018],[0.1281,0.2523,0.2709,10,0.5,0.03,0.6993,0.1962,0.1787,0.8942,0.4104],[0.1905,0.1263,0.4178,10,0.64,0.03,0.6993,0.1962,0.2794,0.7067,0.65],[-0.3482,0.4045,-0.0375,10,0.07,0.33,0.7923,0.2682,-0.2429,0.9646,0.1031],[-0.1567,0.2917,0.4138,10,0.5,0.33,0.7923,0.2682,-0.0274,0.8481,0.5292],[0.0349,-0.0955,0.865,10,0.93,0.33,0.7923,0.2682,0.1224,0.6541,0.7464],[-0.6821,0.2473,0.044,10,0,0.65,0.8915,0.345,-0.5052,0.8359,0.2144],[-0.4594,0.1162,0.5687,10,0.5,0.65,0.8915,0.345,-0.2589,0.7355,0.6261],[-0.2367,-0.3341,1.0934,10,1,0.65,0.8915,0.345,-0.0565,0.5679,0.8211],[-0.8463,0.0171,0.1726,10,0.055,0.84,0.9504,0.3906,-0.6317,0.7273,0.2682],[-0.6481,-0.0996,0.6395,10,0.5,0.84,0.9504,0.3906,-0.3824,0.6464,0.6603],[-0.4499,-0.5004,1.1065,10,0.945,0.84,0.9504,0.3906,-0.1592,0.5063,0.8476],[-0.8772,-0.2733,0.5067,10,0.335,0.99,0.9969,0.4266,-0.7103,0.6361,0.3015],[-0.8038,-0.3165,0.6798,10,0.5,0.99,0.9969,0.4266,-0.4666,0.5715,0.6751],[-0.7303,-0.4651,0.853,10,0.665,0.99,0.9969,0.4266,-0.2348,0.4548,0.8591],[0.1934,0.1743,0.4272,11,0.36,0.03,0.7106,0.2316,-0.0624,0.7132,0.6982],[0.1982,0.2799,0.2901,11,0.5,0.03,0.7106,0.2316,-0.063,0.9002,0.431],[0.2029,0.3087,0.153,11,0.64,0.03,0.7106,0.2316,-0.0524,0.9984,-0.0214],[0.4689,0.0039,0.7037,11,0.07,0.33,0.8036,0.3036,0.1232,0.6647,0.7369],[0.4836,0.3284,0.2825,11,0.5,0.33,0.8036,0.3036,0.1769,0.8634,0.4725],[0.4983,0.4169,-0.1386,11,0.93,0.33,0.8036,0.3036,0.219,0.9756,-0.0139],[0.7699,-0.194,0.7942,11,0,0.65,0.9028,0.3804,0.3254,0.5802,0.7467],[0.787,0.1833,0.3045,11,0.5,0.65,0.9028,0.3804,0.4408,0.7556,0.4846],[0.8041,0.2862,-0.1852,11,1,0.65,0.9028,0.3804,0.5182,0.8552,-0.0036],[0.9512,-0.3395,0.7742,11,0.055,0.84,0.9617,0.426,0.4362,0.5179,0.7358],[0.9664,-0.0037,0.3384,11,0.5,0.84,0.9617,0.426,0.5769,0.6654,0.4738],[0.9817,0.0879,-0.0974,11,0.945,0.84,0.9617,0.426,0.6656,0.7463,0.0025],[1.1023,-0.3181,0.5317,11,0.335,0.99,1.0082,0.462,0.5151,0.4655,0.7197],[1.1079,-0.1936,0.3701,11,0.5,0.99,1.0082,0.462,0.6667,0.5882,0.4578],[1.1136,-0.1597,0.2085,11,0.665,0.99,1.0082,0.462,0.7575,0.6529,0.0068],[0.0532,0.3453,0.6701,13,0.36,0.03,0.6769,0.395,-0.4058,0.7752,0.484],[0.134,0.4378,0.5357,13,0.5,0.03,0.6769,0.395,-0.2523,0.9497,0.1855],[0.2147,0.4425,0.4013,13,0.64,0.03,0.6769,0.395,-0.0077,0.9737,-0.2276],[0.1851,0.2523,1.1263,13,0.07,0.33,0.7699,0.467,-0.2924,0.7407,0.6048],[0.4332,0.5364,0.7135,13,0.5,0.33,0.7699,0.467,-0.0994,0.9435,0.3161],[0.6812,0.5509,0.3007,13,0.93,0.33,0.7699,0.467,0.1791,0.9735,-0.1426],[0.4434,0.0985,1.4171,13,0,0.65,0.8691,0.5438,-0.146,0.6718,0.7262],[0.7318,0.4289,0.9371,13,0.5,0.65,0.8691,0.5438,0.1015,0.88,0.4641],[1.0203,0.4457,0.4571,13,1,0.65,0.8691,0.5438,0.4088,0.9123,-0.024],[0.6508,-0.0387,1.4999,13,0.055,0.84,0.928,0.5894,-0.0519,0.615,0.7868],[0.9075,0.2553,1.0727,13,0.5,0.84,0.928,0.5894,0.227,0.8085,0.543],[1.1642,0.2703,0.6455,13,0.945,0.84,0.928,0.5894,0.5419,0.8388,0.0535],[0.9565,-0.0352,1.329,13,0.335,0.99,0.9745,0.6254,0.0228,0.5635,0.8258],[1.0516,0.0739,1.1706,13,0.5,0.99,0.9745,0.6254,0.3214,0.7369,0.5947],[1.1468,0.0794,1.0122,13,0.665,0.99,0.9745,0.6254,0.6354,0.7638,0.1133],[-0.062,0.4683,0.451,12,0.36,0.03,0.7323,0.3962,-0.0194,0.9853,-0.1695],[0.0566,0.4529,0.5739,12,0.5,0.03,0.7323,0.3962,0.3068,0.9354,0.1759],[0.1753,0.3419,0.6967,12,0.64,0.03,0.7323,0.3962,0.5098,0.7544,0.4135],[-0.5826,0.5892,0.4344,12,0.07,0.33,0.8253,0.4682,-0.1975,0.9801,-0.0194],[-0.2182,0.542,0.8118,12,0.5,0.33,0.8253,0.4682,0.1735,0.9193,0.3533],[0.1462,0.201,1.1892,12,0.93,0.33,0.8253,0.4682,0.4139,0.7149,0.5636],[-0.9416,0.458,0.6201,12,0,0.65,0.9245,0.545,-0.4057,0.898,0.1704],[-0.5179,0.4031,1.0589,12,0.5,0.65,0.9245,0.545,-0.0025,0.8367,0.5476],[-0.0941,0.0066,1.4977,12,1,0.65,0.9245,0.545,0.2847,0.6387,0.7148],[-1.0576,0.2492,0.8309,12,0.055,0.84,0.9834,0.5906,-0.517,0.8087,0.2805],[-0.6805,0.2004,1.2215,12,0.5,0.84,0.9834,0.5906,-0.1108,0.7547,0.6467],[-0.3033,-0.1525,1.612,12,0.945,0.84,0.9834,0.5906,0.2001,0.5785,0.7908],[-0.9357,0.0089,1.2185,12,0.335,0.99,1.0299,0.6266,-0.5902,0.7237,0.3577],[-0.7958,-0.0092,1.3633,12,0.5,0.99,1.0299,0.6266,-0.191,0.678,0.7099],[-0.656,-0.14,1.5081,12,0.665,0.99,1.0299,0.6266,0.1324,0.5254,0.8405],[-0.1377,0.4484,0.8352,10,0.36,0.03,0.6564,0.4186,-0.5002,0.8481,0.175],[0.0272,0.5156,0.8032,10,0.5,0.03,0.6564,0.4186,-0.0974,0.9892,0.1097],[0.1921,0.4887,0.7711,10,0.64,0.03,0.6564,0.4186,0.3657,0.9306,0.0143],[-0.4308,0.3288,1.2712,10,0.07,0.33,0.7494,0.4906,-0.4875,0.7912,0.3693],[0.0757,0.5352,1.1727,10,0.5,0.33,0.7494,0.4906,-0.0608,0.9392,0.3378],[0.5823,0.4526,1.0742,10,0.93,0.33,0.7494,0.4906,0.4267,0.8769,0.2214],[-0.4295,0.0813,1.6751,10,0,0.65,0.8486,0.5674,-0.4495,0.6889,0.5686],[0.1595,0.3213,1.5607,10,0.5,0.65,0.8486,0.5674,-0.015,0.8183,0.5746],[0.7484,0.2253,1.4462,10,1,0.65,0.8486,0.5674,0.4703,0.7638,0.4421],[-0.2884,-0.1402,1.8877,10,0.055,0.84,0.9075,0.613,-0.4168,0.6132,0.671],[0.2358,0.0734,1.7858,10,0.5,0.84,0.9075,0.613,0.0118,0.7218,0.692],[0.76,-0.0121,1.6839,10,0.945,0.84,0.9075,0.613,0.4819,0.6764,0.557],[0.1099,-0.251,1.9998,10,0.335,0.99,0.954,0.649,-0.3876,0.5496,0.7401],[0.3043,-0.1718,1.962,10,0.5,0.99,0.954,0.649,0.0314,0.6399,0.7678],[0.4986,-0.2034,1.9242,10,0.665,0.99,0.954,0.649,0.484,0.6025,0.6346],[-0.0114,0.5286,0.6656,12,0.36,0.03,0.7513,0.6608,0.3594,0.9076,-0.2169],[0.0006,0.5252,0.7797,12,0.5,0.03,0.7513,0.6608,0.3981,0.8881,0.2298],[0.0126,0.4574,0.8939,12,0.64,0.03,0.7513,0.6608,0.3708,0.7406,0.5604],[-0.2664,0.6815,0.4496,12,0.07,0.33,0.8443,0.7328,0.2779,0.9313,-0.2355],[-0.2295,0.6709,0.8003,12,0.5,0.33,0.8443,0.7328,0.3232,0.905,0.2767],[-0.1927,0.4629,1.151,12,0.93,0.33,0.8443,0.7328,0.3001,0.7216,0.6238],[-0.5147,0.7219,0.4447,12,0,0.65,0.9435,0.8096,0.1565,0.9531,-0.2592],[-0.4718,0.7096,0.8524,12,0.5,0.65,0.9435,0.8096,0.2124,0.9163,0.3395],[-0.429,0.4677,1.2602,12,1,0.65,0.9435,0.8096,0.2058,0.6875,0.6964],[-0.6533,0.6827,0.5256,12,0.055,0.84,1.0024,0.8552,0.0611,0.9596,-0.2747],[-0.6151,0.6717,0.8885,12,0.5,0.84,1.0024,0.8552,0.126,0.915,0.3833],[-0.577,0.4564,1.2514,12,0.945,0.84,1.0024,0.8552,0.1394,0.6581,0.7399],[-0.7431,0.6226,0.776,12,0.335,0.99,1.0489,0.8912,-0.0295,0.9575,-0.287],[-0.7289,0.6186,0.9106,12,0.5,0.99,1.0489,0.8912,0.0448,0.906,0.4208],[-0.7148,0.5387,1.0452,12,0.665,0.99,1.0489,0.8912,0.0817,0.6291,0.773],[0.0281,0.4617,0.9585,11,0.36,0.03,0.6392,0.7112,-0.5114,0.7026,0.4949],[0.0609,0.5313,0.8631,11,0.5,0.03,0.6392,0.7112,-0.4822,0.8536,0.1972],[0.0937,0.5444,0.7678,11,0.64,0.03,0.6392,0.7112,-0.3639,0.9053,-0.2193],[0.1706,0.4662,1.2174,11,0.07,0.33,0.7322,0.7832,-0.4666,0.6789,0.5669],[0.2714,0.6798,0.9247,11,0.5,0.33,0.7322,0.7832,-0.4347,0.8617,0.2619],[0.3721,0.72,0.632,11,0.93,0.33,0.7322,0.7832,-0.2992,0.9305,-0.2114],[0.3816,0.482,1.322,11,0,0.65,0.8314,0.86,-0.4053,0.6416,0.6512],[0.4988,0.7304,0.9816,11,0.5,0.65,0.8314,0.86,-0.3639,0.8636,0.349],[0.616,0.7772,0.6412,11,1,0.65,0.8314,0.86,-0.2024,0.959,-0.1982],[0.5259,0.4831,1.3291,11,0.055,0.84,0.8903,0.9056,-0.361,0.612,0.7037],[0.6302,0.7041,1.0262,11,0.5,0.84,0.8903,0.9056,-0.308,0.8579,0.4112],[0.7345,0.7458,0.7232,11,0.945,0.84,0.8903,0.9056,-0.1249,0.9745,-0.1863],[0.6916,0.5802,1.1841,11,0.335,0.99,0.9368,0.9416,-0.3216,0.584,0.7454],[0.7303,0.6621,1.0718,11,0.5,0.99,0.9368,0.9416,-0.2546,0.8474,0.466],[0.7689,0.6776,0.9595,11,0.665,0.99,0.9368,0.9416,-0.0495,0.9835,-0.1738],[-0.03,0.4867,0.9899,13,0.36,0.03,0.7662,0.7138,-0.3979,0.8123,-0.4264],[0.0792,0.5338,1.0253,13,0.5,0.03,0.7662,0.7138,-0.013,0.9377,-0.3472],[0.1884,0.5166,1.0608,13,0.64,0.03,0.7662,0.7138,0.4117,0.8908,-0.1921],[-0.3167,0.5228,1.1554,13,0.07,0.33,0.8592,0.7858,-0.4849,0.8045,-0.343],[0.0187,0.6674,1.2643,13,0.5,0.33,0.8592,0.7858,-0.0662,0.9674,-0.2445],[0.354,0.6145,1.3733,13,0.93,0.33,0.8592,0.7858,0.4212,0.9042,-0.0716],[-0.4539,0.5093,1.3867,13,0,0.65,0.9584,0.8626,-0.5885,0.7764,-0.2256],[-0.0639,0.6774,1.5134,13,0.5,0.65,0.9584,0.8626,-0.1415,0.9859,-0.0897],[0.326,0.6159,1.6401,13,1,0.65,0.9584,0.8626,0.4239,0.9004,0.0978],[-0.4782,0.4649,1.5426,13,0.055,0.84,1.0173,0.9082,-0.6517,0.7453,-0.1408],[-0.1312,0.6145,1.6554,13,0.5,0.84,1.0173,0.9082,-0.1959,0.9802,0.0297],[0.2159,0.5598,1.7681,13,0.945,0.84,1.0173,0.9082,0.4182,0.8814,0.2198],[-0.3198,0.4825,1.7234,13,0.335,0.99,1.0638,0.9442,-0.6997,0.7114,-0.0664],[-0.1912,0.538,1.7652,13,0.5,0.99,1.0638,0.9442,-0.2427,0.9602,0.1384],[-0.0625,0.5177,1.807,13,0.665,0.99,1.0638,0.9442,0.4078,0.8531,0.3255],[0.0144,0.4794,1.0051,0,0.36,0.01,0.6207,0.7294,-0.6524,0.7559,0.054],[0.0761,0.5201,0.9665,0,0.5,0.01,0.6207,0.7294,-0.3979,0.901,-0.1729],[0.1379,0.5201,0.9279,0,0.64,0.01,0.6207,0.7294,-0.0184,0.91,-0.4142],[-0.0358,0.4973,1.2346,0,0.035,0.29,0.7075,0.7966,-0.6707,0.7333,0.1113],[0.1692,0.6327,1.1064,0,0.5,0.29,0.7075,0.7966,-0.404,0.9058,-0.1278],[0.3743,0.6327,0.9783,0,0.965,0.29,0.7075,0.7966,0.0209,0.9171,-0.398],[0.0392,0.5436,1.4141,0,0,0.61,0.8067,0.8734,-0.6911,0.698,0.1878],[0.2597,0.6892,1.2763,0,0.5,0.61,0.8067,0.8734,-0.4114,0.9094,-0.0609],[0.4802,0.6892,1.1385,0,1,0.61,0.8067,0.8734,0.079,0.9246,-0.3726],[0.1592,0.5735,1.4948,0,0.145,0.83,0.8749,0.9262,-0.7035,0.6661,0.2477],[0.3157,0.6769,1.3969,0,0.5,0.83,0.8749,0.9262,-0.4164,0.9092,-0.0017],[0.4723,0.6769,1.2991,0,0.855,0.83,0.8749,0.9262,0.1303,0.9281,-0.3488],[0.3238,0.6262,1.5051,0,0.42,0.99,0.9245,0.9646,-0.7111,0.6381,0.2952],[0.3591,0.6495,1.4831,0,0.5,0.99,0.9245,0.9646,-0.4195,0.9064,0.0502],[0.3943,0.6495,1.461,0,0.58,0.99,0.9245,0.9646,0.1753,0.9287,-0.3267],[-0.0116,0.4306,0.5746,8,0.36,0.01,0.7696,0.7282,-0.2217,0.6912,-0.6879],[0.0493,0.4642,0.603,8,0.5,0.01,0.7696,0.7282,0.1014,0.7824,-0.6144],[0.1102,0.4602,0.6314,8,0.64,0.01,0.7696,0.7282,0.4492,0.7745,-0.4455],[-0.217,0.5008,0.6364,8,0.035,0.29,0.8564,0.7954,-0.2707,0.6762,-0.6852],[-0.0147,0.6124,0.7307,8,0.5,0.29,0.8564,0.7954,0.079,0.7861,-0.613],[0.1876,0.599,0.825,8,0.965,0.29,0.8564,0.7954,0.4668,0.7761,-0.4239],[-0.3147,0.5966,0.7709,8,0,0.61,0.9556,0.8722,-0.3371,0.6526,-0.6786],[-0.0972,0.7166,0.8723,8,0.5,0.61,0.9556,0.8722,0.0459,0.7908,-0.6103],[0.1204,0.7022,0.9738,8,1,0.61,0.9556,0.8722,0.492,0.7775,-0.3917],[-0.3027,0.6571,0.9003,8,0.145,0.83,1.0238,0.925,-0.3902,0.6309,-0.6706],[-0.1482,0.7423,0.9723,8,0.5,0.83,1.0238,0.925,0.0166,0.7942,-0.6074],[0.0062,0.7321,1.0443,8,0.855,0.83,1.0238,0.925,0.5134,0.7776,-0.3629],[-0.2126,0.7249,1.0323,8,0.42,0.99,1.0734,0.9634,-0.4331,0.6113,-0.6623],[-0.1778,0.7441,1.0486,8,0.5,0.99,1.0734,0.9634,-0.0095,0.7966,-0.6044],[-0.143,0.7418,1.0648,8,0.58,0.99,1.0734,0.9634,0.5318,0.7769,-0.3371]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,12,13,16,13,17,16,13,14,17,14,18,17,14,15,18,15,19,18,23,24,21,23,21,20,24,25,22,24,22,21,26,27,24,26,24,23,27,28,25,27,25,24,29,30,27,29,27,26,30,31,28,30,28,27,32,33,30,32,30,29,33,34,31,33,31,30,38,39,36,38,36,35,39,40,37,39,37,36,41,42,39,41,39,38,42,43,40,42,40,39,44,45,42,44,42,41,45,46,43,45,43,42,47,48,45,47,45,44,48,49,46,48,46,45,53,54,51,53,51,50,54,55,52,54,52,51,56,57,54,56,54,53,57,58,55,57,55,54,59,60,57,59,57,56,60,61,58,60,58,57,62,63,60,62,60,59,63,64,61,63,61,60,68,69,66,68,66,65,69,70,67,69,67,66,71,72,69,71,69,68,72,73,70,72,70,69,74,75,72,74,72,71,75,76,73,75,73,72,77,78,75,77,75,74,78,79,76,78,76,75,83,84,81,83,81,80,84,85,82,84,82,81,86,87,84,86,84,83,87,88,85,87,85,84,89,90,87,89,87,86,90,91,88,90,88,87,92,93,90,92,90,89,93,94,91,93,91,90,98,99,96,98,96,95,99,100,97,99,97,96,101,102,99,101,99,98,102,103,100,102,100,99,104,105,102,104,102,101,105,106,103,105,103,102,107,108,105,107,105,104,108,109,106,108,106,105,113,114,111,113,111,110,114,115,112,114,112,111,116,117,114,116,114,113,117,118,115,117,115,114,119,120,117,119,117,116,120,121,118,120,118,117,122,123,120,122,120,119,123,124,121,123,121,120,128,129,126,128,126,125,129,130,127,129,127,126,131,132,129,131,129,128,132,133,130,132,130,129,134,135,132,134,132,131,135,136,133,135,133,132,137,138,135,137,135,134,138,139,136,138,136,135,143,144,141,143,141,140,144,145,142,144,142,141,146,147,144,146,144,143,147,148,145,147,145,144,149,150,147,149,147,146,150,151,148,150,148,147,152,153,150,152,150,149,153,154,151,153,151,150,158,159,156,158,156,155,159,160,157,159,157,156,161,162,159,161,159,158,162,163,160,162,160,159,164,165,162,164,162,161,165,166,163,165,163,162,167,168,165,167,165,164,168,169,166,168,166,165]},{\"vertices\":[[0.0411,0,-0.0206,14,0,0,0.9,-1,0.8944,0,-0.4473],[-0.0317,0.0312,-0.0119,14,0.3333,0,0.9,-1,-0.6883,0.6779,-0.2584],[-0.0095,-0.0312,0.0325,14,0.6667,0,0.9,-1,-0.2061,-0.6779,0.7057],[0.0411,0,-0.0206,14,1,0,0.9,-1,0.8944,0,-0.4473],[0.1243,0.4203,0.5345,14,0,0.5,0.9,-1,0.8147,0,0.5799],[0.0978,0.4409,0.5045,14,0.3333,0.5,0.9,-1,-0.2047,0.7924,-0.5746],[0.0873,0.3997,0.5193,14,0.6667,0.5,0.9,-1,-0.6099,-0.7924,-0.0054],[0.1243,0.4203,0.5345,14,1,0.5,0.9,-1,0.8147,0,0.5799],[0.1258,0.52,1.1186,14,0,1,0.9,-1,0.974,0,-0.2266],[0.117,0.5252,1.1203,14,0.3333,1,0.9,-1,-0.5003,0.864,0.0562],[0.1172,0.5148,1.121,14,0.6667,1,0.9,-1,-0.4737,-0.864,0.1704],[0.1258,0.52,1.1186,14,1,1,0.9,-1,0.974,0,-0.2266],[-0.0308,0.3374,0.0049,10,0.23,0.07,0.7117,0.2058,-0.0266,0.9996,0.0113],[0.2097,0.0234,0.5716,10,0.77,0.07,0.7117,0.2058,0.2597,0.7014,0.6638],[-0.5935,0.3202,0.0087,10,0.005,0.56,0.8636,0.3234,-0.4359,0.8808,0.185],[-0.1525,-0.2554,1.0476,10,0.995,0.56,0.8636,0.3234,-0.0063,0.5949,0.8038],[-0.9246,-0.2237,0.368,10,0.205,0.98,0.9938,0.4242,-0.7056,0.6421,0.2995],[-0.6618,-0.5667,0.9871,10,0.795,0.98,0.9938,0.4242,-0.2299,0.4583,0.8585],[0.227,0.0908,0.5534,11,0.23,0.07,0.723,0.2412,-0.0387,0.7085,0.7047],[0.2455,0.3501,0.0245,11,0.77,0.07,0.723,0.2412,-0.0191,0.9996,-0.0206],[0.6849,-0.1269,0.7783,11,0.005,0.56,0.8749,0.3588,0.2697,0.607,0.7476],[0.7188,0.3485,-0.1913,11,0.995,0.56,0.8749,0.3588,0.4382,0.8988,-0.0066],[1.0884,-0.4027,0.6569,11,0.205,0.98,1.0051,0.4596,0.5101,0.469,0.721],[1.1086,-0.1193,0.079,11,0.795,0.98,1.0051,0.4596,0.752,0.6591,0.0065],[0.0191,0.2811,0.8169,13,0.23,0.07,0.6893,0.4046,-0.3922,0.7721,0.5],[0.3306,0.4686,0.2985,13,0.77,0.07,0.6893,0.4046,0.0149,0.9759,-0.2178],[0.3637,0.1566,1.3471,13,0.005,0.56,0.8412,0.5222,-0.1892,0.6947,0.694],[0.9347,0.5004,0.3967,13,0.995,0.56,0.8412,0.5222,0.3432,0.9374,-0.0596],[0.8716,-0.108,1.4477,13,0.205,0.98,0.9714,0.623,0.0178,0.567,0.8235],[1.212,0.0968,0.8813,13,0.795,0.98,0.9714,0.623,0.6296,0.7692,0.1094],[-0.2073,0.504,0.3702,12,0.23,0.07,0.7447,0.4058,-0.0411,0.9876,-0.1518],[0.2503,0.2602,0.8441,12,0.77,0.07,0.7447,0.4058,0.4986,0.7508,0.4332],[-0.8551,0.5234,0.5529,12,0.005,0.56,0.8966,0.5234,-0.348,0.9303,0.116],[-0.0161,0.0766,1.4217,12,0.995,0.56,0.8966,0.5234,0.3232,0.6637,0.6746],[-1.0385,0.0382,1.0946,12,0.205,0.98,1.0268,0.6242,-0.5858,0.7296,0.3529],[-0.5385,-0.2281,1.6124,12,0.795,0.98,1.0268,0.6242,0.1369,0.529,0.8375],[-0.2842,0.3981,0.9142,10,0.23,0.07,0.6688,0.4282,-0.4997,0.8427,0.2004],[0.3519,0.4759,0.7906,10,0.77,0.07,0.6688,0.4282,0.3745,0.9264,0.0407],[-0.453,0.1709,1.566,10,0.005,0.56,0.8207,0.5458,-0.4626,0.7215,0.5152],[0.7132,0.3134,1.3393,10,0.995,0.56,0.8207,0.5458,0.461,0.8008,0.3824],[-0.0479,-0.296,2.0178,10,0.205,0.98,0.9509,0.6466,-0.3896,0.5539,0.7358],[0.6471,-0.211,1.8827,10,0.795,0.98,0.9509,0.6466,0.4841,0.6075,0.6298],[-0.0534,0.5556,0.561,12,0.23,0.07,0.7637,0.6704,0.3499,0.9108,-0.2192],[-0.0071,0.4183,1.0014,12,0.77,0.07,0.7637,0.6704,0.3622,0.7387,0.5685],[-0.4464,0.7247,0.4317,12,0.005,0.56,0.9156,0.788,0.1951,0.9478,-0.2522],[-0.3615,0.473,1.239,12,0.995,0.56,0.9156,0.788,0.2345,0.6989,0.6757],[-0.7466,0.6298,0.6689,12,0.205,0.98,1.0458,0.8888,-0.023,0.9579,-0.2862],[-0.696,0.4798,1.15,12,0.795,0.98,1.0458,0.8888,0.0857,0.6312,0.7708],[0.0253,0.4209,1.0564,11,0.23,0.07,0.6516,0.7208,-0.506,0.6999,0.504],[0.1518,0.5803,0.6888,11,0.77,0.07,0.6516,0.7208,-0.3564,0.9085,-0.2184],[0.3192,0.483,1.3014,11,0.005,0.56,0.8035,0.8384,-0.4241,0.6536,0.6269],[0.5513,0.7752,0.6275,11,0.995,0.56,0.8035,0.8384,-0.2333,0.9511,-0.2026],[0.6545,0.5188,1.2693,11,0.205,0.98,0.9337,0.9392,-0.3243,0.586,0.7426],[0.7928,0.6929,0.8676,11,0.795,0.98,0.9337,0.9392,-0.055,0.9831,-0.1747],[-0.1397,0.4659,0.9887,13,0.23,0.07,0.7786,0.7234,-0.4088,0.812,-0.4166],[0.2814,0.5235,1.1255,13,0.77,0.07,0.7786,0.7234,0.4132,0.8931,-0.1779],[-0.423,0.5236,1.3191,13,0.005,0.56,0.9305,0.841,-0.5586,0.787,-0.2619],[0.3491,0.6292,1.57,13,0.995,0.56,0.9305,0.841,0.4244,0.9043,0.0455],[-0.4171,0.4445,1.6832,13,0.205,0.98,1.0607,0.9418,-0.6966,0.7139,-0.0715],[0.043,0.5074,1.8327,13,0.795,0.98,1.0607,0.9418,0.4087,0.8554,0.3183],[-0.0223,0.4688,1.0704,0,0.23,0.07,0.6393,0.7438,-0.6563,0.7516,0.0656],[0.2159,0.5474,0.9216,0,0.77,0.07,0.6393,0.7438,-0.0107,0.9115,-0.4111],[0.0284,0.5423,1.3855,0,0.005,0.56,0.7912,0.8614,-0.688,0.7043,0.175],[0.4649,0.6864,1.1127,0,0.995,0.56,0.7912,0.8614,0.0687,0.9236,-0.3772],[0.2261,0.5656,1.5591,0,0.205,0.98,0.9214,0.9622,-0.7107,0.64,0.2921],[0.4863,0.6515,1.3965,0,0.795,0.98,0.9214,0.9622,0.1723,0.9287,-0.3282]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38,44,45,43,44,43,42,46,47,45,46,45,44,50,51,49,50,49,48,52,53,51,52,51,50,56,57,55,56,55,54,58,59,57,58,57,56,62,63,61,62,61,60,64,65,63,64,63,62]}],[{\"vertices\":[[0.0447,0,0.0109,14,0,0,0.9,-1,0.9716,0,0.2364],[-0.0193,0.0377,-0.0179,14,0.3333,0,0.9,-1,-0.4197,0.8196,-0.3901],[-0.0254,-0.0377,0.0071,14,0.6667,0,0.9,-1,-0.552,-0.8196,0.1537],[0.0447,0,0.0109,14,1,0,0.9,-1,0.9716,0,0.2364],[-0.0465,0.1154,0.2852,14,0,0.25,0.9,-1,0.982,0,0.1886],[-0.0979,0.1454,0.2667,14,0.3333,0.25,0.9,-1,-0.4466,0.8334,-0.3255],[-0.1011,0.0854,0.2833,14,0.6667,0.25,0.9,-1,-0.5354,-0.8334,0.1369],[-0.0465,0.1154,0.2852,14,1,0.25,0.9,-1,0.982,0,0.1886],[-0.0241,0.0955,0.5393,14,0,0.5,0.9,-1,0.9368,0,-0.3499],[-0.0581,0.1168,0.5598,14,0.3333,0.5,0.9,-1,-0.3696,0.8188,0.4393],[-0.0632,0.0742,0.5461,14,0.6667,0.5,0.9,-1,-0.5671,-0.8188,-0.0894],[-0.0241,0.0955,0.5393,14,1,0.5,0.9,-1,0.9368,0,-0.3499],[0.0705,-0.0598,0.8053,14,0,0.75,0.9,-1,0.9234,0,-0.3838],[0.0517,-0.0492,0.8227,14,0.3333,0.75,0.9,-1,-0.2493,0.666,0.703],[0.045,-0.0705,0.8063,14,0.6667,0.75,0.9,-1,-0.6741,-0.666,-0.3193],[0.0705,-0.0598,0.8053,14,1,0.75,0.9,-1,0.9234,0,-0.3838],[0.1755,-0.33,1.0676,14,0,1,0.9,-1,0.9191,0,-0.3939],[0.1686,-0.3261,1.0743,14,0.3333,1,0.9,-1,-0.2323,0.646,0.7272],[0.1659,-0.3339,1.068,14,0.6667,1,0.9,-1,-0.6868,-0.646,-0.3332],[0.1755,-0.33,1.0676,14,1,1,0.9,-1,0.9191,0,-0.3939],[-0.0833,0.032,0.3395,11,0.36,0.03,0.6993,0.204,-0.2637,0.7167,0.6457],[-0.0495,0.1107,0.2415,11,0.5,0.03,0.6993,0.204,-0.1852,0.9035,0.3864],[-0.0158,0.1314,0.1436,11,0.64,0.03,0.6993,0.204,-0.0419,0.9981,-0.0455],[0.0724,-0.0888,0.6062,11,0.07,0.33,0.7923,0.276,-0.1061,0.6693,0.7354],[0.176,0.1531,0.3053,11,0.5,0.33,0.7923,0.276,0.0211,0.8695,0.4935],[0.2796,0.2167,0.0044,11,0.93,0.33,0.7923,0.276,0.2028,0.9786,0.0356],[0.2967,-0.2399,0.7215,11,0,0.65,0.8915,0.3528,0.0762,0.5876,0.8055],[0.4171,0.0413,0.3716,11,0.5,0.65,0.8915,0.3528,0.2612,0.7685,0.5841],[0.5376,0.1153,0.0218,11,1,0.65,0.8915,0.3528,0.478,0.8687,0.1297],[0.4482,-0.356,0.7365,11,0.055,0.84,0.9504,0.3984,0.1822,0.5271,0.8301],[0.5555,-0.1057,0.4251,11,0.5,0.84,0.9504,0.3984,0.3931,0.682,0.6167],[0.6627,-0.0398,0.1137,11,0.945,0.84,0.9504,0.3984,0.618,0.7655,0.179],[0.6213,-0.348,0.5932,11,0.335,0.99,0.9969,0.4344,0.2608,0.4756,0.8401],[0.6611,-0.2552,0.4778,11,0.5,0.99,0.9969,0.4344,0.4843,0.6064,0.6306],[0.7008,-0.2308,0.3623,11,0.665,0.99,0.9969,0.4344,0.7074,0.6745,0.2113],[-0.1695,0.1602,0.2485,12,0.36,0.03,0.7106,0.2284,-0.0166,0.9982,-0.0575],[-0.1135,0.1392,0.3582,12,0.5,0.03,0.7106,0.2284,0.1927,0.9147,0.3552],[-0.0576,0.0493,0.468,12,0.64,0.03,0.7106,0.2284,0.3187,0.7278,0.6072],[-0.5214,0.2332,0.159,12,0.07,0.33,0.8036,0.3004,-0.2844,0.9559,0.074],[-0.3496,0.1689,0.4962,12,0.5,0.33,0.8036,0.3004,-0.0368,0.8652,0.5],[-0.1778,-0.1074,0.8333,12,0.93,0.33,0.8036,0.3004,0.143,0.6729,0.7257],[-0.8135,0.0759,0.2273,12,0,0.65,0.9028,0.3772,-0.5518,0.8065,0.2124],[-0.6137,0.0011,0.6193,12,0.5,0.65,0.9028,0.3772,-0.2869,0.7339,0.6157],[-0.4139,-0.3201,1.0114,12,1,0.65,0.9028,0.3772,-0.0563,0.5764,0.8153],[-0.9568,-0.1339,0.3268,12,0.055,0.84,0.9617,0.4228,-0.6704,0.6883,0.2771],[-0.779,-0.2004,0.6757,12,0.5,0.84,0.9617,0.4228,-0.4128,0.633,0.6549],[-0.6012,-0.4863,1.0246,12,0.945,0.84,0.9617,0.4228,-0.1675,0.5073,0.8453],[-0.9775,-0.3781,0.5869,12,0.335,0.99,1.0082,0.4588,-0.7398,0.5936,0.3167],[-0.9115,-0.4028,0.7163,12,0.5,0.99,1.0082,0.4588,-0.4948,0.5514,0.6717],[-0.8456,-0.5088,0.8457,12,0.665,0.99,1.0082,0.4588,-0.2472,0.4508,0.8577],[-0.1001,0.0021,0.7158,13,0.36,0.03,0.6769,0.2416,-0.2813,0.7759,0.5646],[-0.0067,0.0773,0.6191,13,0.5,0.03,0.6769,0.2416,-0.014,0.9385,0.345],[0.0866,0.0773,0.5225,13,0.64,0.03,0.6769,0.2416,0.3158,0.9488,0.0072],[-0.0939,-0.1976,1.1067,13,0.07,0.33,0.7699,0.3136,-0.1202,0.6878,0.7159],[0.1928,0.0336,0.8098,13,0.5,0.33,0.7699,0.3136,0.1788,0.8299,0.5285],[0.4796,0.0336,0.5128,13,0.93,0.33,0.7699,0.3136,0.5081,0.8389,0.1952],[0.0486,-0.4872,1.3829,13,0,0.65,0.8691,0.3904,0.0471,0.5613,0.8263],[0.3821,-0.2184,1.0376,13,0.5,0.65,0.8691,0.3904,0.3513,0.6596,0.6645],[0.7155,-0.2184,0.6924,13,1,0.65,0.8691,0.3904,0.6531,0.6656,0.3612],[0.1957,-0.712,1.4823,13,0.055,0.84,0.928,0.436,0.1339,0.4823,0.8657],[0.4925,-0.4728,1.175,13,0.5,0.84,0.928,0.436,0.4276,0.5552,0.7134],[0.7892,-0.4728,0.8677,13,0.945,0.84,0.928,0.436,0.7065,0.5594,0.4335],[0.4759,-0.807,1.3907,13,0.335,0.99,0.9745,0.472,0.194,0.422,0.8856],[0.586,-0.7183,1.2768,13,0.5,0.99,0.9745,0.472,0.4749,0.478,0.7389],[0.696,-0.7183,1.1629,13,0.665,0.99,0.9745,0.472,0.7349,0.4812,0.4779],[-0.0974,0.0146,0.6971,10,0.36,0.03,0.7323,0.266,-0.2483,0.9481,0.1985],[0.0128,0.002,0.7582,10,0.5,0.03,0.7323,0.266,0.1582,0.8997,0.4067],[0.123,-0.0811,0.8193,10,0.64,0.03,0.7323,0.266,0.45,0.7334,0.5095],[-0.4664,-0.0312,0.7944,10,0.07,0.33,0.8253,0.338,-0.3873,0.797,0.4634],[-0.1279,-0.0699,0.982,10,0.5,0.33,0.8253,0.338,0.004,0.7605,0.6493],[0.2106,-0.3254,1.1696,10,0.93,0.33,0.8253,0.338,0.3132,0.6306,0.7101],[-0.6777,-0.3242,0.9992,10,0,0.65,0.9245,0.4148,-0.4725,0.5947,0.6504],[-0.2841,-0.3692,1.2174,10,0.5,0.65,0.9245,0.4148,-0.1318,0.5743,0.8079],[0.1095,-0.6662,1.4356,10,1,0.65,0.9245,0.4148,0.1663,0.4956,0.8525],[-0.7128,-0.6199,1.1709,10,0.055,0.84,0.9834,0.4604,-0.4984,0.4859,0.718],[-0.3625,-0.6599,1.3651,10,0.5,0.84,0.9834,0.4604,-0.1915,0.4724,0.8603],[-0.0123,-0.9243,1.5593,10,0.945,0.84,0.9834,0.4604,0.0897,0.4176,0.9042],[-0.5423,-0.9241,1.4164,10,0.335,0.99,1.0299,0.4964,-0.5107,0.4109,0.7552],[-0.4124,-0.9389,1.4884,10,0.5,0.99,1.0299,0.4964,-0.229,0.4012,0.8869],[-0.2826,-1.0369,1.5603,10,0.665,0.99,1.0299,0.4964,0.0366,0.3608,0.9319],[0.0582,-0.2965,1.006,4,0.36,0.01,0.6502,0.2924,-0.5455,0.6974,0.4648],[0.1342,-0.2449,0.994,4,0.5,0.01,0.6502,0.2924,-0.2436,0.8358,0.4921],[0.2103,-0.2364,0.9819,4,0.64,0.01,0.6502,0.2924,0.1748,0.8767,0.4481],[-0.0984,-0.4975,1.2236,4,0.035,0.29,0.737,0.3596,-0.4946,0.6015,0.6274],[0.1542,-0.3262,1.1836,4,0.5,0.29,0.737,0.3596,-0.1959,0.7086,0.6778],[0.4068,-0.298,1.1436,4,0.965,0.29,0.737,0.3596,0.1992,0.7393,0.6433],[-0.0827,-0.7491,1.4414,4,0,0.61,0.8362,0.4364,-0.4242,0.4817,0.7668],[0.1889,-0.5649,1.3984,4,0.5,0.61,0.8362,0.4364,-0.1402,0.551,0.8226],[0.4605,-0.5346,1.3554,4,1,0.61,0.8362,0.4364,0.2118,0.5698,0.794],[0.0349,-0.9573,1.5743,4,0.145,0.83,0.9044,0.4892,-0.3752,0.4026,0.8349],[0.2278,-0.8265,1.5437,4,0.5,0.83,0.9044,0.4892,-0.1062,0.4513,0.8861],[0.4206,-0.805,1.5132,4,0.855,0.83,0.9044,0.4892,0.2141,0.4639,0.8596],[0.2175,-1.0874,1.6555,4,0.42,0.99,0.954,0.5276,-0.3413,0.3493,0.8726],[0.2609,-1.0579,1.6486,4,0.5,0.99,0.954,0.5276,-0.0843,0.3862,0.9185],[0.3044,-1.0531,1.6417,4,0.58,0.99,0.954,0.5276,0.2139,0.3956,0.8932],[-0.1235,0.0481,0.5758,9,0.36,0.01,0.7451,0.3314,-0.5348,0.841,-0.0824],[-0.0373,0.0855,0.5863,9,0.5,0.01,0.7451,0.3314,-0.1411,0.9893,-0.037],[0.0488,0.0742,0.5969,9,0.64,0.01,0.7451,0.3314,0.3307,0.9435,0.0219],[-0.3493,-0.0122,0.7258,9,0.035,0.29,0.8319,0.3986,-0.5901,0.7938,0.1471],[-0.0631,0.1118,0.7609,9,0.5,0.29,0.8319,0.3986,-0.1856,0.9527,0.2407],[0.223,0.0743,0.796,9,0.965,0.29,0.8319,0.3986,0.3193,0.9026,0.2888],[-0.378,-0.1241,0.9254,9,0,0.61,0.9311,0.4754,-0.6113,0.6791,0.4063],[-0.0703,0.0092,0.9631,9,0.5,0.61,0.9311,0.4754,-0.219,0.8085,0.5462],[0.2374,-0.0311,1.0009,9,1,0.61,0.9311,0.4754,0.2754,0.768,0.5782],[-0.2873,-0.2449,1.0761,9,0.145,0.83,0.9993,0.5282,-0.5992,0.5774,0.5547],[-0.0689,-0.1502,1.103,9,0.5,0.83,0.9993,0.5282,-0.2271,0.6728,0.7042],[0.1496,-0.1789,1.1298,9,0.855,0.83,0.9993,0.5282,0.2334,0.6436,0.7289],[-0.1221,-0.3248,1.198,9,0.42,0.99,1.0489,0.5666,-0.5808,0.5011,0.6415],[-0.0729,-0.3035,1.204,9,0.5,0.99,1.0489,0.5666,-0.2272,0.5731,0.7873],[-0.0236,-0.3099,1.2101,9,0.58,0.99,1.0489,0.5666,0.202,0.5515,0.8093],[0.0698,-0.2048,0.9796,6,0.36,0.01,0.633,0.377,-0.1446,0.8101,0.5681],[0.1095,-0.1758,0.9289,6,0.5,0.01,0.633,0.377,0.1208,0.9482,0.2937],[0.1491,-0.1829,0.8781,6,0.64,0.01,0.633,0.377,0.3965,0.915,-0.0749],[0.0867,-0.2922,1.1763,6,0.035,0.29,0.7198,0.4442,0.0074,0.7274,0.6861],[0.2184,-0.196,1.0078,6,0.5,0.29,0.7198,0.4442,0.2983,0.8511,0.4321],[0.3501,-0.2195,0.8392,6,0.965,0.29,0.7198,0.4442,0.5674,0.8213,0.0592],[0.2061,-0.4171,1.273,6,0,0.61,0.819,0.521,0.1718,0.6018,0.7799],[0.3477,-0.3136,1.0918,6,0.5,0.61,0.819,0.521,0.4674,0.6916,0.5507],[0.4893,-0.3389,0.9105,6,1,0.61,0.819,0.521,0.7148,0.6704,0.1988],[0.3314,-0.5317,1.2841,6,0.145,0.83,0.8872,0.5738,0.2684,0.5093,0.8177],[0.4319,-0.4582,1.1554,6,0.5,0.83,0.8872,0.5738,0.5527,0.5749,0.6034],[0.5325,-0.4762,1.0267,6,0.855,0.83,0.8872,0.5738,0.7812,0.5597,0.2763],[0.4655,-0.6063,1.2372,6,0.42,0.99,0.9368,0.6122,0.3284,0.4439,0.8337],[0.4882,-0.5898,1.2082,6,0.5,0.99,0.9368,0.6122,0.5997,0.4944,0.6292],[0.5108,-0.5938,1.1792,6,0.58,0.99,0.9368,0.6122,0.8142,0.4829,0.3222]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,12,13,16,13,17,16,13,14,17,14,18,17,14,15,18,15,19,18,23,24,21,23,21,20,24,25,22,24,22,21,26,27,24,26,24,23,27,28,25,27,25,24,29,30,27,29,27,26,30,31,28,30,28,27,32,33,30,32,30,29,33,34,31,33,31,30,38,39,36,38,36,35,39,40,37,39,37,36,41,42,39,41,39,38,42,43,40,42,40,39,44,45,42,44,42,41,45,46,43,45,43,42,47,48,45,47,45,44,48,49,46,48,46,45,53,54,51,53,51,50,54,55,52,54,52,51,56,57,54,56,54,53,57,58,55,57,55,54,59,60,57,59,57,56,60,61,58,60,58,57,62,63,60,62,60,59,63,64,61,63,61,60,68,69,66,68,66,65,69,70,67,69,67,66,71,72,69,71,69,68,72,73,70,72,70,69,74,75,72,74,72,71,75,76,73,75,73,72,77,78,75,77,75,74,78,79,76,78,76,75,83,84,81,83,81,80,84,85,82,84,82,81,86,87,84,86,84,83,87,88,85,87,85,84,89,90,87,89,87,86,90,91,88,90,88,87,92,93,90,92,90,89,93,94,91,93,91,90,98,99,96,98,96,95,99,100,97,99,97,96,101,102,99,101,99,98,102,103,100,102,100,99,104,105,102,104,102,101,105,106,103,105,103,102,107,108,105,107,105,104,108,109,106,108,106,105,113,114,111,113,111,110,114,115,112,114,112,111,116,117,114,116,114,113,117,118,115,117,115,114,119,120,117,119,117,116,120,121,118,120,118,117,122,123,120,122,120,119,123,124,121,123,121,120]},{\"vertices\":[[0.0447,0,0.0109,14,0,0,0.9,-1,0.9716,0,0.2364],[-0.0193,0.0377,-0.0179,14,0.3333,0,0.9,-1,-0.4197,0.8196,-0.3901],[-0.0254,-0.0377,0.0071,14,0.6667,0,0.9,-1,-0.552,-0.8196,0.1537],[0.0447,0,0.0109,14,1,0,0.9,-1,0.9716,0,0.2364],[-0.0241,0.0955,0.5393,14,0,0.5,0.9,-1,0.9368,0,-0.3499],[-0.0581,0.1168,0.5598,14,0.3333,0.5,0.9,-1,-0.3696,0.8188,0.4393],[-0.0632,0.0742,0.5461,14,0.6667,0.5,0.9,-1,-0.5671,-0.8188,-0.0894],[-0.0241,0.0955,0.5393,14,1,0.5,0.9,-1,0.9368,0,-0.3499],[0.1755,-0.33,1.0676,14,0,1,0.9,-1,0.9191,0,-0.3939],[0.1686,-0.3261,1.0743,14,0.3333,1,0.9,-1,-0.2323,0.646,0.7272],[0.1659,-0.3339,1.068,14,0.6667,1,0.9,-1,-0.6868,-0.646,-0.3332],[0.1755,-0.33,1.0676,14,1,1,0.9,-1,0.9191,0,-0.3939],[-0.0849,-0.029,0.4401,11,0.23,0.07,0.7117,0.2136,-0.244,0.712,0.6584],[0.0452,0.1628,0.0622,11,0.77,0.07,0.7117,0.2136,-0.0119,0.9993,-0.0357],[0.2308,-0.1877,0.6973,11,0.005,0.56,0.8636,0.3312,0.0246,0.6136,0.7893],[0.4693,0.1639,0.0046,11,0.995,0.56,0.8636,0.3312,0.4034,0.9091,0.1039],[0.583,-0.4104,0.6804,11,0.205,0.98,0.9938,0.432,0.2558,0.4791,0.8397],[0.7252,-0.2008,0.2676,11,0.795,0.98,0.9938,0.432,0.7021,0.6807,0.2094],[-0.2528,0.1919,0.165,12,0.23,0.07,0.723,0.238,-0.0504,0.9979,-0.0413],[-0.0371,-0.0219,0.5884,12,0.77,0.07,0.723,0.238,0.2968,0.7227,0.6242],[-0.7352,0.145,0.2004,12,0.005,0.56,0.8749,0.3556,-0.4837,0.8573,0.1763],[-0.3397,-0.247,0.9767,12,0.995,0.56,0.8749,0.3556,-0.0008,0.6067,0.7949],[-1.0206,-0.3442,0.4823,12,0.205,0.98,1.0051,0.4564,-0.7358,0.5998,0.3144],[-0.7849,-0.5779,0.9449,12,0.795,0.98,1.0051,0.4564,-0.2422,0.4545,0.8572],[-0.159,-0.065,0.8298,13,0.23,0.07,0.6893,0.2512,-0.2606,0.7666,0.5868],[0.2011,0.0802,0.4569,13,0.77,0.07,0.6893,0.2512,0.3433,0.9387,0.0326],[0.0003,-0.3903,1.3137,13,0.005,0.56,0.8412,0.3688,0.0022,0.5986,0.801],[0.6605,-0.1242,0.6301,13,0.995,0.56,0.8412,0.3688,0.6197,0.7166,0.32],[0.3827,-0.8595,1.474,13,0.205,0.98,0.9714,0.4696,0.1902,0.4259,0.8845],[0.7762,-0.7009,1.0666,13,0.795,0.98,0.9714,0.4696,0.7333,0.4862,0.4752],[-0.2171,0.0264,0.671,10,0.23,0.07,0.7447,0.2756,-0.2697,0.9333,0.2373],[0.208,-0.1583,0.9066,10,0.77,0.07,0.7447,0.2756,0.433,0.7223,0.5393],[-0.6317,-0.2154,0.9342,10,0.005,0.56,0.8966,0.3932,-0.4547,0.6507,0.6082],[0.1476,-0.554,1.3662,10,0.995,0.56,0.8966,0.3932,0.2059,0.534,0.82],[-0.6416,-0.8926,1.3512,10,0.205,0.98,1.0268,0.494,-0.51,0.4156,0.7531],[-0.1772,-1.0944,1.6087,10,0.795,0.98,1.0268,0.494,0.0399,0.3644,0.9304],[-0.0079,-0.3538,1.0578,4,0.23,0.07,0.6688,0.3068,-0.536,0.6784,0.5025],[0.2854,-0.2379,1.0114,4,0.77,0.07,0.6688,0.3068,0.1812,0.8501,0.4945],[-0.0871,-0.6986,1.4077,4,0.005,0.56,0.8207,0.4244,-0.4355,0.5003,0.7484],[0.4507,-0.4862,1.3225,4,0.995,0.56,0.8207,0.4244,0.2107,0.5955,0.7753],[0.0986,-1.1513,1.6675,4,0.205,0.98,0.9509,0.5252,-0.3434,0.3525,0.8705],[0.4191,-1.0248,1.6167,4,0.795,0.98,0.9509,0.5252,0.2139,0.3996,0.8914],[0.0556,-0.2309,1.0446,6,0.23,0.07,0.6516,0.3914,-0.1124,0.7953,0.5957],[0.2086,-0.1887,0.8488,6,0.77,0.07,0.6516,0.3914,0.4352,0.8991,-0.0463],[0.1875,-0.3902,1.2578,6,0.005,0.56,0.8035,0.509,0.1477,0.6226,0.7684],[0.4679,-0.3128,0.8989,6,0.995,0.56,0.8035,0.509,0.6959,0.6955,0.1789],[0.4013,-0.6421,1.3117,6,0.205,0.98,0.9337,0.6098,0.3249,0.4479,0.833],[0.5683,-0.5959,1.0978,6,0.795,0.98,0.9337,0.6098,0.8125,0.4876,0.3196]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38,44,45,43,44,43,42,46,47,45,46,45,44]}],[{\"vertices\":[[0.0409,0,-0.0211,14,0,0,0.9,-1,0.8887,0,-0.4586],[-0.0308,0.0328,-0.0095,14,0.3333,0,0.9,-1,-0.6695,0.7134,-0.207],[-0.0101,-0.0328,0.0306,14,0.6667,0,0.9,-1,-0.2192,-0.7134,0.6656],[0.0409,0,-0.0211,14,1,0,0.9,-1,0.8887,0,-0.4586],[0.1475,0.21,0.2274,14,0,0.2,0.9,-1,0.8511,0,-0.525],[0.0908,0.2391,0.2442,14,0.3333,0.2,0.9,-1,-0.6393,0.7644,-0.084],[0.1071,0.181,0.2705,14,0.6667,0.2,0.9,-1,-0.2118,-0.7644,0.609],[0.1475,0.21,0.2274,14,1,0.2,0.9,-1,0.8511,0,-0.525],[0.4652,0.1853,0.5078,14,0,0.4,0.9,-1,0.587,0,-0.8096],[0.444,0.2105,0.548,14,0.3333,0.4,0.9,-1,-0.1198,0.839,0.5307],[0.4335,0.1602,0.5404,14,0.6667,0.4,0.9,-1,-0.4672,-0.839,0.2789],[0.4652,0.1853,0.5078,14,1,0.4,0.9,-1,0.587,0,-0.8096],[0.6598,0.2445,0.8502,14,0,0.6,0.9,-1,0.999,0,0.0448],[0.6273,0.2602,0.8379,14,0.3333,0.6,0.9,-1,-0.4774,0.7121,-0.5148],[0.6263,0.2289,0.8596,14,0.6667,0.6,0.9,-1,-0.5216,-0.7121,0.47],[0.6598,0.2445,0.8502,14,1,0.6,0.9,-1,0.999,0,0.0448],[0.6938,0.3807,1.1196,14,0,0.8,0.9,-1,0.7617,0,-0.6479],[0.6787,0.3928,1.1342,14,0.3333,0.8,0.9,-1,-0.3187,0.8607,0.397],[0.6769,0.3687,1.1322,14,0.6667,0.8,0.9,-1,-0.443,-0.8607,0.2509],[0.6938,0.3807,1.1196,14,1,0.8,0.9,-1,0.7617,0,-0.6479],[0.8741,0.31,1.2857,14,0,1,0.9,-1,0.6904,0,-0.7234],[0.8688,0.315,1.293,14,0.3333,1,0.9,-1,-0.2046,0.8439,0.4959],[0.8671,0.305,1.2914,14,0.6667,1,0.9,-1,-0.4858,-0.8439,0.2275],[0.8741,0.31,1.2857,14,1,1,0.9,-1,0.6904,0,-0.7234],[-0.0269,0.1609,0.0821,13,0.36,0.03,0.6993,0.2582,0.0049,0.9371,-0.3491],[0.054,0.1703,0.1895,13,0.5,0.03,0.6993,0.2582,0.2929,0.9558,0.026],[0.1349,0.1045,0.2968,13,0.64,0.03,0.6993,0.2582,0.4878,0.8028,0.3427],[-0.4022,0.253,0.0377,13,0.07,0.33,0.7923,0.3302,-0.1388,0.9477,-0.2875],[-0.1538,0.2819,0.3674,13,0.5,0.33,0.7923,0.3302,0.1863,0.9723,0.1412],[0.0947,0.0796,0.6971,13,0.93,0.33,0.7923,0.3302,0.4144,0.7825,0.4647],[-0.6629,0.213,0.1756,13,0,0.65,0.8915,0.407,-0.3286,0.9247,-0.1924],[-0.374,0.2466,0.559,13,0.5,0.65,0.8915,0.407,0.032,0.9552,0.2941],[-0.0851,0.0114,0.9423,13,1,0.65,0.8915,0.407,0.3098,0.7339,0.6045],[-0.7735,0.1159,0.3161,13,0.055,0.84,0.9504,0.4526,-0.4523,0.8837,-0.1207],[-0.5164,0.1458,0.6573,13,0.5,0.84,0.9504,0.4526,-0.0779,0.916,0.3936],[-0.2593,-0.0635,0.9985,13,0.945,0.84,0.9504,0.4526,0.2353,0.6886,0.6859],[-0.7328,0.0235,0.597,13,0.335,0.99,0.9969,0.4886,-0.5492,0.8337,-0.058],[-0.6374,0.0346,0.7235,13,0.5,0.99,0.9969,0.4886,-0.17,0.8656,0.471],[-0.5421,-0.0431,0.85,13,0.665,0.99,0.9969,0.4886,0.1714,0.644,0.7456],[0.3201,0.1608,0.5826,12,0.36,0.03,0.7106,0.2128,-0.0959,0.7929,0.6017],[0.3533,0.2363,0.4495,12,0.5,0.03,0.7106,0.2128,0.0002,0.9647,0.2635],[0.3865,0.2349,0.3164,12,0.64,0.03,0.7106,0.2128,0.1178,0.9713,-0.2064],[0.5932,0.017,0.9256,12,0.07,0.33,0.8036,0.2848,0.1156,0.7292,0.6745],[0.6952,0.2488,0.5167,12,0.5,0.33,0.8036,0.2848,0.2654,0.9013,0.3424],[0.7971,0.2445,0.1078,12,0.93,0.33,0.8036,0.2848,0.3908,0.9082,-0.15],[0.9341,-0.257,1.093,12,0,0.65,0.9028,0.3616,0.3352,0.6171,0.7119],[1.0526,0.0125,0.6175,12,0.5,0.65,0.9028,0.3616,0.5262,0.7523,0.3964],[1.1711,0.0076,0.1421,12,1,0.65,0.9028,0.3616,0.6483,0.7576,-0.0757],[1.1543,-0.4954,1.1208,12,0.055,0.84,0.9617,0.4072,0.4478,0.5386,0.7137],[1.2598,-0.2555,0.6977,12,0.5,0.84,0.9617,0.4072,0.6459,0.6439,0.4102],[1.3653,-0.2599,0.2745,12,0.945,0.84,0.9617,0.4072,0.761,0.6479,-0.0331],[1.383,-0.6099,0.9226,12,0.335,0.99,1.0082,0.4432,0.5241,0.4755,0.7066],[1.4221,-0.521,0.7657,12,0.5,0.99,1.0082,0.4432,0.7192,0.5584,0.4134],[1.4613,-0.5226,0.6088,12,0.665,0.99,1.0082,0.4432,0.8275,0.5614,-0.0029],[0.532,0.1588,0.7275,10,0.36,0.03,0.6769,0.5968,-0.2433,0.7566,-0.607],[0.6235,0.2124,0.787,10,0.5,0.03,0.6769,0.5968,0.0865,0.8804,-0.4663],[0.7151,0.2047,0.8464,10,0.64,0.03,0.6769,0.5968,0.4484,0.8657,-0.2225],[0.2174,0.2131,0.7987,10,0.07,0.33,0.7699,0.6688,-0.3263,0.7448,-0.582],[0.4987,0.3774,0.9813,10,0.5,0.33,0.7699,0.6688,0.0298,0.9027,-0.4292],[0.78,0.3539,1.164,10,0.93,0.33,0.7699,0.6688,0.4451,0.8829,-0.1497],[0.0153,0.2472,0.9612,10,0,0.65,0.8691,0.7456,-0.4314,0.7208,-0.5425],[0.3424,0.4383,1.1736,10,0.5,0.65,0.8691,0.7456,-0.0527,0.9269,-0.3716],[0.6695,0.411,1.386,10,1,0.65,0.8691,0.7456,0.4359,0.8989,-0.0441],[-0.0434,0.2442,1.0975,10,0.055,0.84,0.928,0.7912,-0.5019,0.6982,-0.5105],[0.2477,0.4142,1.2865,10,0.5,0.84,0.928,0.7912,-0.1165,0.9389,-0.3239],[0.5388,0.3899,1.4756,10,0.945,0.84,0.928,0.7912,0.4255,0.9042,0.0373],[0.0712,0.3094,1.3097,10,0.335,0.99,0.9745,0.8272,-0.5611,0.6746,-0.4796],[0.1791,0.3724,1.3797,10,0.5,0.99,0.9745,0.8272,-0.177,0.9446,-0.2763],[0.2871,0.3634,1.4498,10,0.665,0.99,0.9745,0.8272,0.413,0.9036,0.1139],[0.6051,0.3067,1.238,11,0.36,0.03,0.7323,0.564,-0.4945,0.7513,0.4371],[0.6913,0.3977,1.1277,11,0.5,0.03,0.7323,0.564,-0.3254,0.9294,0.1741],[0.7775,0.4103,1.0174,11,0.64,0.03,0.7323,0.564,-0.041,0.9784,-0.2026],[0.6435,0.2178,1.6566,11,0.07,0.33,0.8253,0.636,-0.4281,0.7181,0.5488],[0.9083,0.4973,1.3178,11,0.5,0.33,0.8253,0.636,-0.2318,0.9261,0.2978],[1.173,0.536,0.9789,11,0.93,0.33,0.8253,0.636,0.0944,0.9883,-0.1196],[0.8271,0.1196,1.9206,11,0,0.65,0.9245,0.7128,-0.3373,0.6605,0.6708],[1.135,0.4446,1.5266,11,0.5,0.65,0.9245,0.7128,-0.1002,0.8876,0.4496],[1.4428,0.4896,1.1326,11,1,0.65,0.9245,0.7128,0.2739,0.9618,-0.0024],[1.0068,0.0417,1.9869,11,0.055,0.84,0.9834,0.7584,-0.2744,0.6144,0.7397],[1.2807,0.3309,1.6363,11,0.5,0.84,0.9834,0.7584,-0.0084,0.8403,0.5421],[1.5547,0.371,1.2856,11,0.945,0.84,0.9834,0.7584,0.3912,0.9169,0.0791],[1.3037,0.1015,1.8408,11,0.335,0.99,1.0299,0.7944,-0.221,0.5721,0.7899],[1.4052,0.2088,1.7108,11,0.5,0.99,1.0299,0.7944,0.0684,0.7885,0.6112],[1.5068,0.2236,1.5808,11,0.665,0.99,1.0299,0.7944,0.4832,0.8632,0.1465],[0.6933,0.341,1.2355,13,0.36,0.03,0.6564,0.6084,-0.248,0.9517,-0.1809],[0.7974,0.3485,1.2577,13,0.5,0.03,0.6564,0.6084,0.2224,0.9714,-0.0836],[0.9015,0.2963,1.2798,13,0.64,0.03,0.6564,0.6084,0.5835,0.812,0.0146],[0.413,0.3864,1.4244,13,0.07,0.33,0.7494,0.6804,-0.331,0.9417,0.0604],[0.7327,0.4093,1.4923,13,0.5,0.33,0.7494,0.6804,0.1913,0.9659,0.1747],[1.0524,0.2491,1.5603,13,0.93,0.33,0.7494,0.6804,0.5824,0.7791,0.2319],[0.3122,0.2797,1.668,13,0,0.65,0.8486,0.7572,-0.4029,0.8456,0.3501],[0.6839,0.3063,1.747,13,0.5,0.65,0.8486,0.7572,0.135,0.8688,0.4764],[1.0556,0.1201,1.826,13,1,0.65,0.8486,0.7572,0.5451,0.6924,0.4727],[0.3409,0.1355,1.8314,13,0.055,0.84,0.9075,0.8028,-0.4271,0.749,0.5066],[0.6717,0.1591,1.9017,13,0.5,0.84,0.9075,0.8028,0.0948,0.7684,0.633],[1.0025,-0.0066,1.972,13,0.945,0.84,0.9075,0.8028,0.5057,0.6189,0.6011],[0.5446,-0.0018,1.9989,13,0.335,0.99,0.954,0.8388,-0.4355,0.6616,0.6104],[0.6672,0.0069,2.025,13,0.5,0.99,0.954,0.8388,0.0633,0.6772,0.733],[0.7899,-0.0545,2.051,13,0.665,0.99,0.954,0.8388,0.4682,0.5541,0.6883],[0.6346,0.1768,0.8783,3,0.36,0.01,0.7451,0.5364,-0.3508,0.781,0.5166],[0.6441,0.216,0.8005,3,0.5,0.01,0.7451,0.5364,-0.3579,0.9208,0.1549],[0.6537,0.2113,0.7227,3,0.64,0.01,0.7451,0.5364,-0.2978,0.9079,-0.295],[0.7842,0.1886,1.084,3,0.035,0.29,0.8319,0.6036,-0.2645,0.7697,0.5811],[0.816,0.3188,0.8255,3,0.5,0.29,0.8319,0.6036,-0.2611,0.9454,0.195],[0.8477,0.3032,0.5671,3,0.965,0.29,0.8319,0.6036,-0.1939,0.9282,-0.3177],[0.9807,0.2026,1.112,3,0,0.61,0.9311,0.6804,-0.1402,0.7392,0.6587],[1.0148,0.3426,0.8341,3,0.5,0.61,0.9311,0.6804,-0.108,0.9617,0.2518],[1.0489,0.3258,0.5561,3,1,0.61,0.9311,0.6804,-0.0329,0.9381,-0.3448],[1.128,0.195,1.0314,3,0.145,0.83,0.9993,0.7332,-0.0383,0.7028,0.7103],[1.1522,0.2944,0.8341,3,0.5,0.83,0.9993,0.7332,0.0301,0.9546,0.2964],[1.1765,0.2825,0.6368,3,0.855,0.83,0.9993,0.7332,0.1088,0.9262,-0.361],[1.2462,0.2119,0.8832,3,0.42,0.99,1.0489,0.7716,0.0431,0.6667,0.7441],[1.2516,0.2343,0.8387,3,0.5,0.99,1.0489,0.7716,0.1476,0.9325,0.3296],[1.2571,0.2316,0.7942,3,0.58,0.99,1.0489,0.7716,0.227,0.9013,-0.3689],[0.6683,0.3812,1.1085,8,0.36,0.01,0.633,0.744,0.2667,0.8839,-0.3843],[0.7121,0.3768,1.1667,8,0.5,0.01,0.633,0.744,0.5147,0.8567,-0.0325],[0.7559,0.3317,1.2248,8,0.64,0.01,0.633,0.744,0.6463,0.7182,0.2578],[0.4424,0.5115,1.074,8,0.035,0.29,0.7198,0.8112,0.2128,0.9047,-0.3691],[0.5879,0.497,1.2671,8,0.5,0.29,0.7198,0.8112,0.4936,0.8692,0.0291],[0.7335,0.3471,1.4602,8,0.965,0.29,0.7198,0.8112,0.631,0.7008,0.3328],[0.2949,0.5715,1.1814,8,0,0.61,0.819,0.888,0.1285,0.9305,-0.3431],[0.4514,0.5559,1.389,8,0.5,0.61,0.819,0.888,0.4578,0.8808,0.1212],[0.6079,0.3947,1.5967,8,1,0.61,0.819,0.888,0.604,0.6701,0.4316],[0.2413,0.5529,1.3186,8,0.145,0.83,0.8872,0.9408,0.0502,0.9472,-0.3167],[0.3524,0.5418,1.466,8,0.5,0.83,0.8872,0.9408,0.422,0.8837,0.2024],[0.4635,0.4273,1.6135,8,0.855,0.83,0.8872,0.9408,0.5773,0.6399,0.5071],[0.2498,0.5134,1.4814,8,0.42,0.99,0.9368,0.9792,-0.0211,0.9565,-0.2909],[0.2749,0.5109,1.5146,8,0.5,0.99,0.9368,0.9792,0.3877,0.8805,0.2726],[0.2999,0.4851,1.5479,8,0.58,0.99,0.9368,0.9792,0.5528,0.6123,0.5653],[0.744,0.2897,1.2783,6,0.36,0.01,0.76,0.6796,-0.6423,0.7648,0.0509],[0.8162,0.336,1.2477,6,0.5,0.01,0.76,0.6796,-0.3546,0.9275,-0.1184],[0.8884,0.3383,1.217,6,0.64,0.01,0.76,0.6796,0.0713,0.9495,-0.3056],[0.656,0.2673,1.5104,6,0.035,0.29,0.8468,0.7468,-0.6421,0.7448,0.1813],[0.8957,0.4209,1.4086,6,0.5,0.29,0.8468,0.7468,-0.333,0.9426,0.0259],[1.1354,0.4287,1.3069,6,0.965,0.29,0.8468,0.7468,0.151,0.9714,-0.1831],[0.7197,0.2488,1.7058,6,0,0.61,0.946,0.8236,-0.6246,0.6981,0.3501],[0.9775,0.414,1.5964,6,0.5,0.61,0.946,0.8236,-0.2886,0.928,0.2355],[1.2352,0.4224,1.487,6,1,0.61,0.946,0.8236,0.2631,0.9648,0.0058],[0.8362,0.2206,1.8093,6,0.145,0.83,1.0142,0.8764,-0.5982,0.6479,0.4716],[1.0192,0.3379,1.7316,6,0.5,0.83,1.0142,0.8764,-0.2421,0.884,0.3999],[1.2022,0.3439,1.654,6,0.855,0.83,1.0142,0.8764,0.3469,0.9236,0.1632],[1.0026,0.228,1.8499,6,0.42,0.99,1.0638,0.9148,-0.5709,0.6019,0.5583],[1.0439,0.2544,1.8324,6,0.5,0.99,1.0638,0.9148,-0.2001,0.83,0.5207],[1.0851,0.2558,1.8149,6,0.58,0.99,1.0638,0.9148,0.4051,0.869,0.2842]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,8,9,12,9,13,12,9,10,13,10,14,13,10,11,14,11,15,14,12,13,16,13,17,16,13,14,17,14,18,17,14,15,18,15,19,18,16,17,20,17,21,20,17,18,21,18,22,21,18,19,22,19,23,22,27,28,25,27,25,24,28,29,26,28,26,25,30,31,28,30,28,27,31,32,29,31,29,28,33,34,31,33,31,30,34,35,32,34,32,31,36,37,34,36,34,33,37,38,35,37,35,34,42,43,40,42,40,39,43,44,41,43,41,40,45,46,43,45,43,42,46,47,44,46,44,43,48,49,46,48,46,45,49,50,47,49,47,46,51,52,49,51,49,48,52,53,50,52,50,49,57,58,55,57,55,54,58,59,56,58,56,55,60,61,58,60,58,57,61,62,59,61,59,58,63,64,61,63,61,60,64,65,62,64,62,61,66,67,64,66,64,63,67,68,65,67,65,64,72,73,70,72,70,69,73,74,71,73,71,70,75,76,73,75,73,72,76,77,74,76,74,73,78,79,76,78,76,75,79,80,77,79,77,76,81,82,79,81,79,78,82,83,80,82,80,79,87,88,85,87,85,84,88,89,86,88,86,85,90,91,88,90,88,87,91,92,89,91,89,88,93,94,91,93,91,90,94,95,92,94,92,91,96,97,94,96,94,93,97,98,95,97,95,94,102,103,100,102,100,99,103,104,101,103,101,100,105,106,103,105,103,102,106,107,104,106,104,103,108,109,106,108,106,105,109,110,107,109,107,106,111,112,109,111,109,108,112,113,110,112,110,109,117,118,115,117,115,114,118,119,116,118,116,115,120,121,118,120,118,117,121,122,119,121,119,118,123,124,121,123,121,120,124,125,122,124,122,121,126,127,124,126,124,123,127,128,125,127,125,124,132,133,130,132,130,129,133,134,131,133,131,130,135,136,133,135,133,132,136,137,134,136,134,133,138,139,136,138,136,135,139,140,137,139,137,136,141,142,139,141,139,138,142,143,140,142,140,139]},{\"vertices\":[[0.0409,0,-0.0211,14,0,0,0.9,-1,0.8887,0,-0.4586],[-0.0308,0.0328,-0.0095,14,0.3333,0,0.9,-1,-0.6695,0.7134,-0.207],[-0.0101,-0.0328,0.0306,14,0.6667,0,0.9,-1,-0.2192,-0.7134,0.6656],[0.0409,0,-0.0211,14,1,0,0.9,-1,0.8887,0,-0.4586],[0.6327,0.16,0.6773,14,0,0.5,0.9,-1,0.8719,0,-0.4896],[0.5965,0.182,0.6924,14,0.3333,0.5,0.9,-1,-0.5212,0.8483,0.093],[0.6009,0.138,0.7003,14,0.6667,0.5,0.9,-1,-0.3507,-0.8483,0.3966],[0.6327,0.16,0.6773,14,1,0.5,0.9,-1,0.8719,0,-0.4896],[0.8741,0.31,1.2857,14,0,1,0.9,-1,0.6904,0,-0.7234],[0.8688,0.315,1.293,14,0.3333,1,0.9,-1,-0.2046,0.8439,0.4959],[0.8671,0.305,1.2914,14,0.6667,1,0.9,-1,-0.4858,-0.8439,0.2275],[0.8741,0.31,1.2857,14,1,1,0.9,-1,0.6904,0,-0.7234],[-0.1306,0.1731,0.005,13,0.23,0.07,0.7117,0.2678,-0.0123,0.9395,-0.3422],[0.1814,0.0642,0.419,13,0.77,0.07,0.7117,0.2678,0.4793,0.8012,0.3582],[-0.5963,0.2412,0.1278,13,0.005,0.56,0.8636,0.3854,-0.272,0.9362,-0.2225],[-0.0244,0.0417,0.8869,13,0.995,0.56,0.8636,0.3854,0.3421,0.7509,0.565],[-0.7996,0.0228,0.4932,13,0.205,0.98,0.9938,0.4862,-0.5429,0.8375,-0.0623],[-0.4587,-0.0962,0.9456,13,0.795,0.98,0.9938,0.4862,0.1757,0.6472,0.7418],[0.3349,0.1029,0.7151,12,0.23,0.07,0.723,0.2224,-0.0686,0.7871,0.613],[0.4629,0.2458,0.2016,12,0.77,0.07,0.723,0.2224,0.1534,0.9677,-0.2001],[0.8359,-0.1595,1.0552,12,0.005,0.56,0.8749,0.34,0.2764,0.6521,0.706],[1.0706,0.1025,0.1138,12,0.995,0.56,0.8749,0.34,0.5835,0.8063,-0.0969],[1.3414,-0.6611,1.0417,12,0.205,0.98,1.0051,0.4408,0.5194,0.4797,0.7072],[1.4813,-0.505,0.4806,12,0.795,0.98,1.0051,0.4408,0.8237,0.5671,-0.0048],[0.4314,0.1355,0.6989,10,0.23,0.07,0.6893,0.6064,-0.2535,0.7554,-0.6042],[0.7847,0.2239,0.9283,10,0.77,0.07,0.6893,0.6064,0.4482,0.868,-0.214],[0.0641,0.2456,0.9103,10,0.005,0.56,0.8412,0.724,-0.4001,0.7291,-0.5553],[0.7118,0.4077,1.3309,10,0.995,0.56,0.8412,0.724,0.4393,0.895,-0.0774],[-0.0095,0.2629,1.248,10,0.205,0.98,0.9714,0.8248,-0.5571,0.6764,-0.4819],[0.3764,0.3596,1.4987,10,0.795,0.98,0.9714,0.8248,0.414,0.9038,0.1084],[0.555,0.2417,1.3644,11,0.23,0.07,0.7447,0.5736,-0.4867,0.7479,0.4515],[0.8875,0.4415,0.9389,11,0.77,0.07,0.7447,0.5736,-0.0249,0.9809,-0.193],[0.765,0.1563,1.8598,11,0.005,0.56,0.8966,0.6912,-0.3649,0.6792,0.6368],[1.3745,0.5226,1.0796,11,0.995,0.56,0.8966,0.6912,0.2203,0.9747,-0.0383],[1.2151,0.0258,1.9386,11,0.205,0.98,1.0268,0.792,-0.2247,0.575,0.7867],[1.5783,0.2441,1.4737,11,0.795,0.98,1.0268,0.792,0.4772,0.8673,0.142],[0.5881,0.3492,1.2463,13,0.23,0.07,0.6688,0.618,-0.259,0.9538,-0.1521],[0.9896,0.263,1.3316,13,0.77,0.07,0.6688,0.618,0.5849,0.81,0.0419],[0.326,0.3281,1.5964,13,0.005,0.56,0.8207,0.7356,-0.3861,0.8822,0.2695],[1.0619,0.1701,1.7528,13,0.995,0.56,0.8207,0.7356,0.5596,0.7221,0.4067],[0.4482,0.0022,1.9701,13,0.205,0.98,0.9509,0.8364,-0.4352,0.6676,0.6041],[0.8868,-0.092,2.0634,13,0.795,0.98,0.9509,0.8364,0.4708,0.5585,0.6829],[0.6937,0.2702,1.3414,6,0.23,0.07,0.7786,0.694,-0.6431,0.7619,0.0772],[0.972,0.364,1.2233,6,0.77,0.07,0.7786,0.694,0.0869,0.9554,-0.2824],[0.7111,0.2599,1.6747,6,0.005,0.56,0.9305,0.8116,-0.6288,0.7074,0.3228],[1.2214,0.4318,1.4581,6,0.995,0.56,0.9305,0.8116,0.2444,0.9693,-0.0272],[0.8903,0.1627,1.8906,6,0.205,0.98,1.0607,0.9124,-0.5728,0.605,0.553],[1.1944,0.2651,1.7615,6,0.795,0.98,1.0607,0.9124,0.4016,0.873,0.2767]],\"faces\":[0,1,4,1,5,4,1,2,5,2,6,5,2,3,6,3,7,6,4,5,8,5,9,8,5,6,9,6,10,9,6,7,10,7,11,10,14,15,13,14,13,12,16,17,15,16,15,14,20,21,19,20,19,18,22,23,21,22,21,20,26,27,25,26,25,24,28,29,27,28,27,26,32,33,31,32,31,30,34,35,33,34,33,32,38,39,37,38,37,36,40,41,39,40,39,38,44,45,43,44,43,42,46,47,45,46,45,44]}]]"), sn = [
	1197881,
	2253893,
	3703101,
	6069298,
	9419826,
	0xb7d83e,
	0xe0e85a
], cn = [
	1461564,
	2121791,
	2646845,
	5080891,
	8169532,
	0xafc746,
	0xd4d84d
], ln = [
	1461305,
	2121793,
	3306300,
	5540923,
	8432957,
	0xb0c747,
	0xd5d650
], un = [
	7879468,
	0xa54820,
	0xc65622,
	0xd67620,
	0xe8a525,
	0xffc850,
	0xffe55e
];
function dn([e], t, n = !1) {
	let r = e.vertices.findIndex((e) => e[7] >= 0), i = e.vertices.slice(0, r), a = t ? [] : e.faces.slice(0, (r / 4 - 1) * 18);
	if (t) for (let e = 4; e < r; e += 4) a.push(e - 4, e - 3, e, e - 3, e + 1, e);
	for (let o = r; o < e.vertices.length; o += 15) {
		if (n && e.vertices[o][3] >= 10 && (o === r && r !== 24 || t && o === r + 15 && r === 24)) continue;
		let s = e.vertices.slice(o, o + 15);
		if (n && r !== 16) for (let e = 0; e < 15; e += 3) for (let t of [e, e + 2]) {
			let n = s[t].slice();
			for (let t = 0; t < 3; t++) n[t] = s[e + 1][t] + (n[t] - s[e + 1][t]) * (n[3] >= 10 ? .89 : .95);
			s[t] = n;
		}
		let c = i.length;
		if (n && t) {
			for (let e of [
				1,
				6,
				7,
				8,
				13
			]) i.push(s[e]);
			for (let e of [
				0,
				1,
				2,
				0,
				2,
				3,
				1,
				4,
				2,
				2,
				4,
				3
			]) a.push(c + e);
		} else if (t) {
			for (let e of [
				0,
				2,
				6,
				7,
				8,
				12,
				14
			]) i.push(s[e]);
			for (let e of [
				0,
				2,
				3,
				0,
				3,
				1,
				1,
				3,
				4,
				2,
				5,
				3,
				3,
				5,
				6,
				3,
				6,
				4
			]) a.push(c + e);
		} else {
			for (let e of [
				0,
				1,
				2,
				4
			]) i.push(...s.slice(3 * e, 3 * e + 3));
			for (let e = 0; e < 3; e++) for (let t = 0; t < 2; t++) {
				let r = c + e * 3 + t;
				n && e === 2 ? a.push(r, c + 10, r + 1) : a.push(r, r + 3, r + 1, r + 1, r + 3, r + 4);
			}
		}
	}
	return {
		vertices: i,
		faces: a
	};
}
var fn, pn;
function mn(e, t, n, r, i, o, s, c, l = !1, u = !1, d = !1, f = -1, p = d, m = !1, h = !0) {
	p && !pn && (pn = on.map((e) => [dn(e, !1), dn(e, !0)])), m && !fn && (fn = on.map((e) => [dn(e, !1, !0), dn(e, !0, !0)]));
	let g = (m ? fn : p ? pn : on)[t][Number(l)], _ = e.p.length / 3, v = u ? un : m && h ? cn : d ? ln : sn, y = new a(Math.cos(r) * Math.cos(i), Math.sin(i), Math.sin(r) * Math.cos(i)), b = new a(y.z, 0, -y.x).normalize().applyAxisAngle(y, s), x = y.clone().cross(b), S = (e, t, n) => b.clone().multiplyScalar(e).addScaledVector(x, t).addScaledVector(y, n);
	for (let [t, r, i, s, l, u, p, _, b, x, C] of g.vertices) {
		let g = S(t, m ? r * 1.45 : r, i).multiplyScalar(o).add(n), w = S(b, x, C);
		d && _ >= 0 && w.lerp(new a(.33 * y.x, .91, .33 * y.z), .57).normalize(), m && h && _ >= 0 && w.lerp(new a(y.x * .54, .85, y.z * .54), .29).normalize();
		let T = m && h ? .14 * (g.y - n.y) / o + .07 * (u - .5) : 0, E = d ? T + .47 + .62 * (_ - .47) + .095 * w.y - .06 : _, D = f >= 0 ? [
			0xf7a455,
			6019264,
			9862355,
			0xe37688,
			7191022,
			0xffdc58
		][f] : v[Math.max(0, Math.min(6, Math.floor((E + c) * 6.5)))], O = Y(e, g, s, l, u, _ < 0 ? 0xba8a69 : D, p * (_ < 0 ? .78 : d ? .84 + .18 * u : .97), _ < 0 ? 0 : .32 * u);
		e.leafNormals.push(O, w.x, w.y, w.z);
	}
	for (let t of g.faces) e.index.push(t + _);
}
// src/world/OakAssembly.ts
var hn = [
	[
		[
			1,
			5,
			9,
			8,
			.83
		],
		[
			4,
			-49,
			8,
			-17,
			.71
		],
		[
			5,
			67,
			5,
			6,
			.79
		],
		[
			0,
			-13,
			28,
			5,
			.68
		]
	],
	[
		[
			2,
			14,
			9,
			6,
			.82
		],
		[
			5,
			-36,
			4,
			-16,
			.88
		],
		[
			1,
			84,
			18,
			9,
			.82
		],
		[
			4,
			43,
			-5,
			11,
			.72
		]
	],
	[
		[
			3,
			-19,
			8,
			-8,
			.93
		],
		[
			1,
			46,
			12,
			17,
			1
		],
		[
			4,
			-85,
			2,
			-22,
			.91
		]
	],
	[
		[
			2,
			22,
			1,
			12,
			.84
		],
		[
			1,
			-62,
			26,
			-13,
			1.03
		],
		[
			5,
			-19,
			4,
			16,
			.96
		],
		[
			4,
			91,
			5,
			11,
			.84
		]
	],
	[
		[
			4,
			12,
			2,
			0,
			.88
		],
		[
			1,
			-56,
			11,
			-15,
			.8
		],
		[
			0,
			82,
			22,
			20,
			1.04
		]
	],
	[
		[
			3,
			18,
			7,
			19,
			.86
		],
		[
			2,
			-39,
			13,
			-11,
			.76
		],
		[
			0,
			88,
			9,
			-9,
			1.06
		]
	],
	[
		[
			5,
			9,
			1,
			-5,
			.98
		],
		[
			1,
			74,
			19,
			-10,
			.87
		],
		[
			4,
			-62,
			8,
			25,
			.94
		],
		[
			0,
			-8,
			28,
			16,
			.78
		]
	],
	[
		[
			2,
			4,
			8,
			12,
			.8
		],
		[
			1,
			-83,
			18,
			-18,
			.88
		],
		[
			4,
			54,
			12,
			2,
			.88
		],
		[
			5,
			-32,
			16,
			6,
			.85
		]
	],
	[
		[
			1,
			11,
			23,
			13,
			.94
		],
		[
			3,
			78,
			0,
			-7,
			.81
		],
		[
			2,
			-46,
			5,
			-12,
			.74
		],
		[
			4,
			-93,
			10,
			9,
			.84
		]
	],
	[
		[
			3,
			-24,
			2,
			-9,
			.84
		],
		[
			1,
			61,
			16,
			17,
			.87
		],
		[
			5,
			131,
			11,
			14,
			.95
		],
		[
			1,
			-124,
			8,
			-21,
			.79
		],
		[
			0,
			25,
			37,
			0,
			.78
		]
	]
], gn = Math.PI / 180;
function _n(e, t, n, r, i) {
	let o = new a(Math.cos(n), 0, Math.sin(n)), s = new a(-o.z, 0, o.x), c = [];
	for (let [n, a, l, u] of [
		[
			-.14,
			0,
			.02,
			.06
		],
		[
			.28,
			.08,
			.17,
			.53
		],
		[
			.71,
			-.05,
			.07,
			.43
		],
		[
			1.05,
			.14,
			-.17,
			.045
		]
	]) {
		let d = [
			-1,
			0,
			1
		].map((c) => {
			let d = t.clone().addScaledVector(o, n * r).addScaledVector(s, (a + c * u) * r);
			return d.y += (l - Math.abs(c) * .19) * r, Y(e, d, 0, .5 + c * .09, .31 + .22 * n, i ? 0xb65019 : 2449723, c ? .72 : .93);
		});
		c.length && e.join(c, d, !1), c = d;
	}
}
function vn(e, t, n, r, i, o, s = !1, c = !1, l = {}, u = !1) {
	for (let { origin: f, heading: p, id: m, size: h } of t) {
		let t = m % 10, g = m >= 10 && m < 20, _ = m >= 20, v = (e) => d(e + m * 97, i, 580), y = .043 * (f.y - 6.3) - .022 * f.x + .105 * (v(8) - .5) + .025, b = ([n, i, s, d, v]) => {
			if (c) {
				let c = [
					0,
					1,
					2,
					3,
					1,
					4,
					3,
					4,
					5,
					5
				][t], b = e.index.length, x = [
					-.015,
					-.055,
					-.13,
					.075,
					.023,
					.27
				][c], S = [
					-22,
					4,
					12,
					8,
					-30,
					15,
					-6,
					9,
					12,
					18
				][t], C = Math.abs(i) > 130;
				if (!l.allModules && (C && [
					0,
					2,
					3,
					5,
					6,
					8
				].includes(t) || m >= 30 && ![
					1,
					3,
					5,
					7,
					9
				].includes(t) || g && i > 45 && t % 2) || u && !l.allModules && !l.volume && !l.paint && (C && t !== 4 && t !== 9 || m >= 30 && [3, 7].includes(t) || g && (i > 45 && t !== 0 || n === 4 && [
					2,
					3,
					5,
					6,
					8
				].includes(t)) || !_ && !g && n === 0 && t !== 0)) return;
				let w = n === 4 || C || g && i < 0, T = _ ? t === 0 ? 31 : 19 : Math.abs(i) < 35 ? 12 : 5;
				u && m === 9 && C && (i = 123);
				let E = w ? (n === 4 ? -14 : -23) - t % 3 * 3 : T, D = (u ? s * .74 + S * .4 + E : s + (g ? S * .64 : S) + (C ? -13 : 0)) * gn;
				u && (d = d * 1.27 + (w ? -12 : 9) * Math.cos(p * 2));
				let O = x + (u && !l.volume ? (w ? -.105 : .043) + .035 * Math.cos(p) : 0) + .036 * (f.y - 6.5) - .026 * f.x + (C ? -.19 : _ ? .04 : g ? -.06 : 0);
				if (r && (t < 7 || u && C && t !== 9) && !l.allModules && (C || m >= 30 || g && i < 0)) {
					let n = h * v, r = p + i * gn, s = [];
					for (let [i, c, l] of [
						[
							0,
							.16,
							0
						],
						[
							.93,
							.82,
							.27
						],
						[
							1.52,
							.72,
							.11
						],
						[
							2.02,
							.26,
							-.28
						]
					]) {
						let u = [-1, 1].map((s) => {
							let u = Y(e, f.clone().add(new a(i * Math.cos(r) - s * c * Math.sin(r), l + i * Math.sin(D) + s * c * d * .014, i * Math.sin(r) + s * c * Math.cos(r)).multiplyScalar(n)), 10 + t % 4, .5 + s * c * .6, i / 2.03, o ? 0xc97927 : O > .1 ? 9745465 : O < -.1 ? 2121793 : 5540923, .66 + .19 * i);
							return e.leafNormals.push(u, .26 * Math.cos(r), .96, .26 * Math.sin(r)), u;
						});
						s.length && e.join(s, u, !0), s = u;
					}
					return;
				}
				mn(e, n, f, p + (i + 7 * Math.sin(m)) * gn, D, v * h * (u ? _ ? 1.06 : t === 9 ? 1.13 : t === 0 ? 1.17 : 1.035 : 1) * (_ ? 1.04 : t === 9 ? 1.23 : t === 4 ? 1.16 : t === 3 || t === 1 ? 1.02 : 1.1) * (r ? u ? 1.005 : 1.035 : 1), (d + 12 * Math.sin(t * 3.7 + i)) * gn, l.composition ? y : O, r > 0, o, !l.composition, l.groups ? c : -1, !0, u, !l.volume), l.family !== void 0 && l.family !== c && (e.index.length = b);
			} else mn(e, n, f, p + i * gn, s * gn, v * h * (m >= 20 ? 1.16 : t === 9 ? 1.04 : 1.09), d * gn, y, r > 0, o);
		};
		if (m >= 30) b([
			n === "5B" ? 3 : t % 2 ? 2 : 5,
			0,
			t % 2 ? 29 : 36,
			t % 2 ? 34 : -27,
			.93
		]);
		else if (_) b([
			m % 2 ? 1 : 5,
			-22 + 44 * v(1),
			t % 2 ? -14 : 23,
			17,
			.94
		]);
		else if (n === "5B" && !s && _n(e, f, p, h, o), g) {
			if (n === "5C") {
				let [e, n, r] = [
					[
						21,
						-17,
						28
					],
					[
						-7,
						22,
						-16
					],
					[
						16,
						9,
						26
					],
					[
						-24,
						27,
						-8
					],
					[
						17,
						-13,
						12
					],
					[
						-9,
						32,
						6
					],
					[
						29,
						8,
						-28
					],
					[
						15,
						-12,
						16
					],
					[
						-11,
						24,
						-13
					],
					[
						4,
						3,
						7
					]
				][t];
				b([
					t % 2 ? 2 : 5,
					e,
					n,
					r,
					1
				]), b([
					4,
					e - 78,
					n * .4,
					-r,
					.91
				]), b([
					1,
					e + 66,
					23,
					r,
					.83
				]);
				continue;
			}
			b([
				t % 3 == 0 ? 3 : 1,
				0,
				n === "5B" ? -6 : 15,
				-21,
				1.04
			]), b([
				t % 2 ? 4 : 5,
				t % 2 ? -76 : 62,
				11,
				17,
				.92
			]), b([
				1,
				t % 2 ? 91 : -98,
				13,
				-14,
				.78
			]);
		} else if (b([
			t % 3 == 0 ? 3 : 2,
			t % 2 ? 159 : -155,
			t % 2 ? -13 : 23,
			t % 2 ? -15 : 19,
			.91
		]), n === "5C") for (let e of hn[t]) b(e);
		else if (n === "5A") {
			let e = t === 4 ? 3 : 4;
			for (let n = 0; n < e; n++) {
				let e = n % 2 ? 1 : -1;
				b([
					n === 0 ? 1 : n === 1 ? 5 : n === 2 ? 4 : t % 3 == 0 ? 3 : 1,
					e * (n * 32 + 24 * v(n)),
					n === 2 ? 4 : 4 + 20 * v(n + 12),
					e * (5 + 19 * v(n + 21)),
					.77 + .27 * v(n + 33)
				]);
			}
		} else b([
			2,
			t % 2 ? -12 : 21,
			5,
			8,
			.79
		]), b([
			1,
			76,
			17,
			19,
			.94
		]), b([
			t % 2 ? 4 : 5,
			-56,
			5,
			-12,
			.95
		]), t % 2 == 0 && b([
			0,
			4,
			33,
			-8,
			.93
		]);
	}
}
// src/world/OakMaster.ts
var { sin: X, cos: yn, max: bn, min: xn } = Math, Z = (e, t, n) => new a(e, t, n), Sn = (e, t, n) => Z(t * yn(e), n, t * X(e)), Cn = [
	[
		3,
		-1.56,
		3.77,
		.56,
		-3.94,
		4.45,
		.81,
		1.47
	],
	[
		4,
		1.81,
		4.5,
		-.47,
		3.67,
		5.87,
		-.84,
		1.62
	],
	[
		4,
		-.24,
		4.81,
		-1.97,
		-1.26,
		5.78,
		-3.14,
		1.84
	],
	[
		5,
		-1.95,
		5.34,
		.13,
		-3.17,
		6.43,
		-.24,
		1.81
	],
	[
		5,
		1.45,
		5.06,
		1.78,
		3.23,
		4.94,
		2.05,
		1.16
	],
	[
		6,
		1.42,
		6.15,
		-1.64,
		1.78,
		7.15,
		-2.59,
		1.87
	],
	[
		6,
		-1.21,
		6.32,
		1.97,
		-1.86,
		6.48,
		2.76,
		1.58
	],
	[
		7,
		1.84,
		6.89,
		.43,
		2.5,
		7.79,
		1.04,
		1.73
	],
	[
		7,
		-.91,
		7.21,
		-.7,
		-1.44,
		7.91,
		-.55,
		1.8
	],
	[
		8,
		.98,
		8.27,
		-.71,
		.37,
		8.87,
		-.57,
		1.61
	]
];
function wn(e, t, n = !1) {
	let r = new be(), i = 9.8 * nt[e][0], a = tt.indexOf(e) * 2, o = [];
	for (let [e, s, c, l] of [
		[
			-.015,
			-.34,
			.34,
			0
		],
		[
			.25,
			-.29,
			.32,
			.04
		],
		[
			.36,
			-.75,
			.75,
			.1
		],
		[
			.61,
			-.84,
			.84,
			.19
		],
		[
			.82,
			-.71,
			.69,
			.12
		],
		[
			1.02,
			-.39,
			.38,
			0
		]
	]) {
		let u = [
			s,
			-.19,
			.16,
			c
		].map((o, s) => r.vertex([
			o * i,
			e * i,
			i * l * (n ? .38 : 1) * [
				0,
				.65,
				1,
				-.12
			][s]
		], 0xffffff, 1, (a % 4 + (t ? 4 : 0) + .5 + o / 2.04) / 8, 1 - (Math.floor(a / 4) + .5 - (e - .5) / 2.04) / 4));
		o.length && r.join(o, u, !1), o = u;
	}
	let s = r.build();
	return s.userData.oakPortrait = !0, s;
}
function Tn(e, t = 66, n = !1, i = "mature", a = i === "slender" || i === "windswept" ? "forest" : i === "dense" || i === "broad" ? "ornamental" : "woodland", o, s = {}) {
	let c = o === "7", u = c && !s.volume, f = c || o === "6", p = f && !s.composition && !s.shading;
	if (f && e === 2 && !s.crossed) return wn(i, n, c);
	if (e >= 2) {
		let e = Kt(i, n);
		return o && !s.crossed && (e.setIndex(Array.from(e.index.array.slice(0, e.index.count / 2))), e.userData.oakPortrait = !0), e;
	}
	let m = f ? "5C" : o === "5A" || o === "5B" || o === "5C" ? o : void 0, h = [], g = new be(), _ = (e) => d(e, t, 1043), [v, y, , b, x, S] = nt[i], C = i === "young", w = i === "elder" || i === "hero", T = C ? .57 : w ? 1.18 : i === "slender" ? .72 : 1, E = a === "forest", D = a === "ornamental", O = o ? C ? 4 : w ? 6 : 5 : C ? 5 : w ? 8 : 6, k = (e) => e * l / O + .38 * (_(e + 60) - .5), A = (e) => T * (o ? 1.35 + 1.04 * _(e + 31) : .91 + .82 * _(e + 31));
	function j(t, n, i, a = "branch") {
		let s = a === "bole", c = a === "root", d = new r(t), h = f && e ? s ? 12 : c ? 3 : t.length - 1 : (t.length - 1) * (s ? [
			4,
			3,
			2
		][e] : !e && i >= 6 ? f ? 2 : o && a === "branch" ? 3 : 2 : 1), v = Z(0, 0, 1), y = [];
		for (let e = 0; e <= h; e++) {
			let r = e / h, a = d.getTangent(r), f = d.getPoint(r);
			Math.abs(a.dot(v)) > .98 && (v = Z(1, 0, 0));
			let b = a.clone().cross(v).normalize();
			v = b.clone().cross(a).normalize();
			let x = r * (t.length - 1), S = xn(t.length - 2, Math.floor(x)), C = n[S] + (n[S + 1] - n[S]) * (x - S), w = [];
			for (let e = 0; e <= i; e++) {
				let t = e * l / i + r * 1.68, n = .72 * yn(6 * t - 8 * r + .75 * X(t * 3 + r * 9)) + .37 * X(3 * t + r * 7) + .28 * X(9 * t - r * 11), a = m ? .04 * X(t * 2 + 4 * r) * X(13 * r) + .062 * yn(7 * t + 6 * r) * Math.exp(-((r - .32) ** 2) * 94) : 0, d = C * (1 + (u ? .048 * X(9 * t + 4 * r) * Math.exp(-((r - .24) ** 2) * 85) : 0) + a + (p ? .104 + .031 * X(14 * r + t) : .119) * n + .047 * X(2 * t + 4 * r)), h = f.clone().addScaledVector(v, d * yn(t)).addScaledVector(b, d * X(t));
				if (s && f.y < 2.05) {
					let e = xn(1, (2.05 - f.y) / 2.35), n = Math.PI / 2 - t, r = 0, i = 0;
					for (let t = 0; t < O; t++) {
						let a = n - k(t), o = Math.exp((yn(a) - 1) * (11 + 17 * e + 8 * _(t)));
						r += o * A(t), i += o * (_(103 + t) - .5);
					}
					let a = n + (o ? .8 : .52) * e * i + .15 * X(4 * e);
					h.lerp(f.clone().add(Sn(a, d + r * (p ? .64 : o ? .49 : 1) * e ** 2.16, .09 * e * r)), xn(1, 4 * e));
				}
				let y = (.84 + .38 * n + .13 * X(t - 1.9)) * bn(.36, xn(1, .52 + h.y * .64));
				w.push(Y(g, h, c ? 15 : 14, e / i, c ? r : 1 - r, u && h.y < .28 + .17 * yn(t * 3) && yn(t * 5 + r * 3) > .19 ? 8556611 : p && X(t * 2 + 5 * r) + yn(11 * r) > .81 ? 0xb47a53 : m ? 0xc48b63 : 0xb98465, y * .79));
			}
			e && g.join(y, w, !1), y = w;
		}
		g.cap(y.slice(0, -1));
	}
	let M = [
		Z(0, -.32, 0),
		Z(-.29, .57, .06),
		Z(.08, 1.7, .2),
		Z(.69, 2.93, -.04),
		Z(.28, 3.91, -.27),
		Z(-.38, 4.82, .12),
		Z(-.46, 5.88, .22),
		Z(.27, 6.75, .08),
		Z(.42, 7.59, -.32),
		Z(.3, 8.69, -.52)
	];
	if (M.forEach((e, t) => {
		e.x *= S, e.y += E ? bn(0, t - 1) * .18 : D ? -.08 * t : 0;
	}), j(M, (o ? [
		1.39,
		1.135,
		.86,
		.92,
		.76,
		.65,
		.5,
		.42,
		.3,
		.08
	] : [
		1.21,
		1,
		.76,
		.85,
		.69,
		.64,
		.5,
		.42,
		.3,
		.08
	]).map((e) => e * T), (f ? [23, 9] : o ? [28, 14] : [
		36,
		22,
		12
	])[e], "bole"), e < 2) for (let t = 0; t < O; t++) {
		let n = k(t), r = A(t) * (u && t % 2 == 0 ? 1.18 : 1), i = (_(103 + t) - .5) * .52, a = (e, t, a = 0) => Sn(n + i * e + (u ? .24 : p ? .19 : .12) * X(e * 4) + a, T * .51 + r * e, t);
		if (o) {
			let n = a(.22, .62), r = a(.64, .16, m ? .085 * X(t * 4) : 0), i = a(.98, -.039, m ? .19 * yn(t) : .06);
			j([
				M[2].clone().lerp(M[1], .38),
				n,
				a(.47, .32),
				r,
				i,
				a(1.09, -.27)
			], [
				.36,
				.48,
				.32,
				.211,
				.118,
				.043
			].map((e) => e * T * (.88 + .22 * _(t + 42))), e ? 5 : 8, "root"), !e && t % 2 == 0 && j([
				r,
				a(.81, .075, -.13),
				a(.94, -.18, -.22)
			], [
				.15,
				.09,
				.026
			], 5, "root");
			continue;
		}
		let s = a(.7, .11), c = a(.39, .33);
		j([
			M[1],
			c,
			s,
			a(1.02, .016),
			a(1.27, -.24)
		], [
			.41,
			.34,
			.217,
			.123,
			.036
		].map((e) => e * T), e ? 4 : 7, "root"), !e && t % 2 == 0 && j([
			s,
			a(.96, .07, .18),
			a(1.23, -.19, .31)
		], [
			.16,
			.117,
			.042
		], 5, "root");
	}
	if (!e) {
		let e = Z(.19 * S, 2.18, .19 + (o ? .868 : .79) * T), t = [];
		for (let [n, r] of [
			[1.24, -.25],
			[.83, .077],
			[.55, .041],
			[.33, -.049]
		]) {
			let i = Array.from({ length: 13 }, (t, i) => {
				let a = i * l / 12, o = .21 * n * yn(a), s = .34 * n * X(a);
				return Y(g, e.clone().add(Z(o + s * .43, s, r)), 14, .29 + o * .26, .29 + s * .22, 0xc48d67, n < .62 ? .19 : .87);
			});
			t.length && g.join(t, i, !1), t = i;
		}
		g.cap(t.slice(0, -1));
	}
	let N = g.index.length, P = [];
	Cn.forEach(([t, n, r, a, l, d, g, v], y) => {
		if (C && [
			0,
			2,
			6
		].includes(y) || E && [0, 4].includes(y)) return;
		let b = (E ? 1.04 + .26 * X(y) : D ? -.5 : 0) + x * (9 - y) + (_(y + 23) - .5) * .55, S = M[t], w = i === "windswept" ? .26 * d : 0, O = Z(l * (E ? .74 : D ? 1.18 : 1.055) + w, d + b, g + (_(y + 13) - .5) * .46), k = Z(n + w * .5, r + b * .62, a);
		if (E && y === 7 && O.add(Z(1.09, .91, -.37)), D && y === 6 && O.add(Z(.86, -.52, .43)), o && (y === 4 && O.add(Z(-.38, .31, .27)), y === 0 && O.add(Z(o === "B" ? -.34 : -.11, .05, .08)), y === 1 && (O.x += o === "B" ? .47 : .28), y === 2 && (O.z -= .39), y === 6 && (O.z += .21), y === 8 && (O.x -= .18), y === 7 && (O.x -= .34), y === 9 && (O.y -= o === "B" ? .5 : .38, O.x += o === "B" ? .35 : 0), y === 6 && O.add(Z(.28, .37, -.27))), m && (O.x *= .95, O.y += y === 0 ? .46 : y === 4 ? .19 : y === 7 ? -.27 : y === 9 ? -.14 : 0, y === 6 && (O.x += .48), y === 9 && (O.y -= .46), y === 7 && (O.y += .27), y === 1 && (O.z += .57)), f) {
			let [e, t, n] = [
				[
					-.15,
					-.96,
					.42
				],
				[
					.14,
					-.27,
					-.28
				],
				[
					-.21,
					-.52,
					-.4
				],
				[
					-.24,
					.26,
					-.65
				],
				[
					.18,
					-1.06,
					.18
				],
				[
					.15,
					.12,
					-.32
				],
				[
					-.59,
					-.32,
					.44
				],
				[
					.28,
					.11,
					.18
				],
				[
					-.28,
					.23,
					-.24
				],
				[
					-.42,
					1.47,
					.57
				]
			][y];
			O.add(Z(e, t, n)), k.add(Z(e * .63, t * .84, n * .76));
		}
		c && O.add(Z([
			.18,
			-.22,
			.1,
			.34,
			-.26,
			-.19,
			.28,
			-.31,
			.27,
			-.02
		][y], [
			.59,
			.14,
			.34,
			-.04,
			.53,
			-.12,
			.09,
			-.23,
			-.08,
			.06
		][y], .19 * X(y * 4)));
		let A = S.clone().lerp(k, .37).add(Z(0, .42, y % 2 ? .36 : -.28)), N = k.clone().lerp(O, .47).add(Z(.07, y === 0 ? -.57 : -.24, y % 2 ? -.25 : .32)), ee = S.clone().lerp(M[t - 1], .56), F = T * (.455 - .023 * y);
		if (o) {
			let t = S.clone().lerp(A, .7), n = ee.clone().lerp(S, .13);
			t.y += .12, y === 0 && (k.y += .13, N.y -= .06), y === 1 && (A.z += .19), j(e ? [
				n,
				A,
				k,
				N,
				O
			] : [
				n,
				t,
				A.clone().lerp(k, .29),
				k,
				N,
				O
			], (e ? [
				1.38,
				1.12,
				.71,
				.38,
				.11
			] : [
				1.34,
				1.31,
				.93,
				.68,
				.42,
				.065
			]).map((e) => F * e), e ? 5 : 8);
		} else j([
			ee,
			S,
			A,
			k,
			N,
			O
		], [
			1.11,
			1.43,
			.94,
			.65,
			.46,
			.1
		].map((e) => F * e), [9, 6][e]);
		let te = Math.atan2(O.z - k.z, O.x - k.x), I = te + (y % 2 ? -1 : 1) * (1.24 + .57 * _(40 + y)), L = k.clone().add(Sn(I, 1.1, 1.04 + .63 * _(89 + y)));
		f && L.lerp(O, .46).add(Z(.12 * X(y), [
			-.27,
			.42,
			-.27,
			.52,
			-.78,
			.74,
			.08,
			.33,
			.59,
			.76
		][y], .26 * yn(y))), c && L.add(Z(.24 * yn(y * 3), [
			.49,
			-.26,
			.31,
			.34,
			.4,
			-.38,
			.36,
			-.48,
			.21,
			-.57
		][y], .32 * X(y * 5)));
		let R = k.clone().lerp(L, .46).add(Z(.12, .16, -.17));
		if ((m || !o || s.allShoots || [
			0,
			2,
			5,
			7
		].includes(y) || o !== "C" && [1, 6].includes(y)) && j([
			k,
			R,
			L
		], [
			F * (u ? .97 : p ? .89 : .74),
			F * .4,
			.036
		], e ? 4 : 6), m || !e && (!o || s.allShoots || o === "B" && y % 3 == 0)) {
			let e = N.clone().lerp(O, .77).add(Sn(I, .54, .46));
			j([
				N,
				N.clone().lerp(e, .58).add(Z(.08, .18, 0)),
				e
			], [
				F * .49,
				.071,
				.02
			], 4), m && h.push({
				origin: e,
				heading: te + (y % 2 ? 1 : -1) * .85,
				id: 20 + y,
				size: .93
			});
		}
		if (m) {
			let e = (D ? 1.13 : E ? .89 : 1) * v / 1.17;
			h.push({
				origin: O,
				heading: te,
				id: y,
				size: e
			}, {
				origin: L,
				heading: I,
				id: y + 10,
				size: e * .86
			}, {
				origin: N,
				heading: te + (y % 2 ? 1.74 : -1.83),
				id: 30 + y,
				size: e
			});
		}
		P.push({
			p: O,
			r: v,
			a: te,
			id: y
		}), P.push({
			p: L,
			r: v * .76,
			a: I,
			id: y + 10
		});
	});
	let ee = g.index.length;
	if (m) return vn(g, h, m, e, t, n, s.noCore, f, s, c), Jt(g, N, ee, ee, y, v, b);
	if (o) return an(g, P, o, e, t, n, s), Jt(g, N, ee, ee, y, v, b);
	for (let { p: t, r, a: o, id: s } of P) {
		let c = s < 10, l = r * (D ? 1.13 : E ? .93 : 1) * (i === "dense" ? 1.06 : a === "woodland" ? 1.072 : 1), u = c ? [
			[
				0,
				.07,
				.29,
				.92
			],
			[
				-1.17,
				.58,
				.02,
				.715
			],
			[
				1.38,
				.53,
				.105,
				.69
			],
			[
				.14,
				.64,
				-.09,
				.68
			],
			[
				-2.51,
				.46,
				.28,
				.69
			],
			[
				.73,
				.26,
				-.085,
				.93
			]
		] : [
			[
				0,
				.04,
				.15,
				.94
			],
			[
				1.47,
				.43,
				-.09,
				.73
			],
			[
				-.92,
				.45,
				.035,
				.74
			]
		], d = e === 1 ? c ? 4 : 2 : u.length;
		for (let r = 0; r < d; r++) {
			let [i, a, c, d] = u[r], f = s * 8 + r, p = o + i + .36 * (_(266 + f) - .5), m = t.clone().add(Sn(p, a * l, l * (c + .18 * (_(303 + f) - .5))));
			r === 0 && (m.y -= .14 * l);
			let h = l * (e === 1 ? d * 1.09 : d), v = (.71 + .37 * _(711 + s)) * (r === 0 ? 1.14 : r === 5 ? .54 : r === 3 ? .81 : 1.02);
			$t(g, "shell", m, h, p + .23 * (_(f + 112) - .5), f, v, n, e);
		}
	}
	return Jt(g, N, ee, ee, y, v, b);
}
// src/world/Botanical.ts
var { cos: En, sin: Q, PI: Dn } = Math, On = (e, t) => [
	e[1] * t[2] - e[2] * t[1],
	e[2] * t[0] - e[0] * t[2],
	e[0] * t[1] - e[1] * t[0]
], kn = (e) => {
	let t = Math.hypot(...e) || 1;
	return [
		e[0] / t,
		e[1] / t,
		e[2] / t
	];
}, $ = (e, t, n, r) => [
	e[0] + En(t) * n,
	e[1] + r,
	e[2] + Q(t) * n
], An = (e, t, n) => [
	e[0] + (t[0] - e[0]) * n,
	e[1] + (t[1] - e[1]) * n,
	e[2] + (t[2] - e[2]) * n
], jn = (e, t) => kn([
	t[0] - e[0],
	t[1] - e[1],
	t[2] - e[2]
]), Mn = [
	2703655,
	5403699,
	9414962,
	0xc3d449
], Nn = [
	0xb9725a,
	0xf3a56e,
	0xffdeb5,
	0xfff7dc
], Pn = {
	wisteria: [[
		2114873,
		2910032,
		6135125,
		0xa1c95d
	], [
		5846839,
		0x9e573a,
		0xcf813a,
		0xffc75b
	]],
	elderFig: [[
		2383445,
		2653281,
		5220980,
		9817956
	], [
		6369348,
		0x9c3741,
		0xdb632b,
		0xffad49
	]],
	palm: [[
		2651219,
		4555602,
		5548362,
		8627508
	]],
	cherry: [[
		9975638,
		0xe46691,
		0xff9ab1,
		0xffbacd
	]],
	lilac: [[
		8863619,
		0xbf62ab,
		0xdf89cf,
		0xf9aedd
	]],
	apple: [[
		0xbb5a76,
		0xfc93a0,
		0xffc1b0,
		0xffdbc3
	]]
};
function Fn(e, t) {
	let n = Pn[e];
	return jt(e, t) ?? (t ? n?.[1] : void 0) ?? n?.[0];
}
var In = [
	6895142,
	9855008,
	0xbf7226,
	0xe49520,
	0xffc133,
	0xffdc63
];
function Ln(e, n, r = 66, i = !1, a = "mature", o = !1, s = ct, c = !1) {
	if (typeof s == "string" && e === "oak") {
		let e = Tn(n, r, i, a, void 0, s === "v3" ? void 0 : s);
		return s === "7" && n < 2 ? C(e, "oak", r) : e;
	}
	if (s && e === "oak") return qt(n, r, i, a);
	if (Ke(e)) {
		let [t, o] = {
			pine: [10.4, .82],
			fir: [11.2, .8],
			cedar: [8.3, .93],
			larch: [10.1, .77],
			snowpine: [9.4, .81]
		}[e], [s, l, u, d] = nt[a], f = e === "snowpine";
		return Te(n, {
			seed: r,
			v4: !0,
			habit: f ? "snow" : a,
			height: t * s,
			spread: o * l,
			tiers: f ? 7 + u : void 0,
			lean: f ? d * t : void 0,
			skirt: e === "pine" ? .38 : e === "cedar" ? .28 : void 0,
			palette: c ? Ae(e, i) : e === "larch" && i ? In : void 0
		});
	}
	let u = $e[e], f = new be(), [p, m, h, g, v, y] = nt[a], b = e === "elderFig", x = e === "cherry" || e === "lilac", w = e === "palm", T = e === "dead", E = e === "cactus", D = b || a === "hero", O = n >= 3, k = u.h * p, A = u.w * m, j = (e) => d(e, r, 1597), M = k * (b ? .101 : E ? .096 : w ? .032 : e === "birch" ? .033 : .067) * (a === "hero" ? 1.23 : 1), N = (c ? Fn(e, i) : void 0) ?? (i && u.fall ? u.fall : u.leaf), P = j(41) * l, ee = u.turn * y, F = b ? .43 : w ? .9 : .74, te = (e) => n < 2 ? Math.max(0, e / k - .18) ** 2 * F : 0, I = _ && !E ? new S(e, r) : void 0, L = (e) => .026 + .948 * e;
	function R(e, t, r, i, a, o, s = 0, c = !1) {
		let l = f.vertex(e, a, o, (t % 4 + L(r)) / 4 + (c ? 2 : 0), (Math.floor(t / 4) + L(i)) / 4, te(e[1]), n < 2 ? s : 0);
		return !I || t !== 10 && t !== 11 || s || c || a === 7963706 || a === 0xe3c570 || I.sample(e[0], e[1], e[2], (t % 4 + L(r)) / 4, o, 16).toArray(f.c, l * 3), l;
	}
	function z(t, n, r, i = u.bark, a = e === "birch" ? 11 : E ? 15 : 10) {
		let o = [], s = [
			0,
			0,
			1
		];
		t.forEach((e, c) => {
			let u = jn(t[Math.max(0, c - 1)], t[Math.min(c + 1, t.length - 1)]);
			Math.abs(u[0] * s[0] + u[1] * s[1] + u[2] * s[2]) > .97 && (s = [
				1,
				0,
				0
			]);
			let d = kn(On(u, s));
			s = kn(On(d, u));
			let p = Array.from({ length: r + 1 }, (o, u) => {
				let f = l * u / r + .1 * c, p = En(f * 5 - .31 * c), m = n[c] * (1 + .13 * p);
				return R(e.map((e, t) => e + m * (s[t] * En(f) + d[t] * Q(f))), a, u / r, c / (t.length - 1), i, (.84 + .32 * p + .17 * Q(f)) * (c ? 1 : .76));
			});
			c && f.join(o, p, !1), o = p;
		}), O || f.cap(o.slice(0, -1));
	}
	function B(e, t, r, i, a, o, s, c, l, u, d = !1, p = !1) {
		let m = [], h = n < 2 && !d && !p ? [
			-1,
			0,
			1
		] : [-1, 1];
		for (let g = 0; g <= u; g++) {
			let _ = !d && !p && u <= 2 && s < 6, v = g === 0 && _ ? O ? .17 : n === 2 ? .26 : n ? .22 : .09 : g / u, y = Math.sin(Dn * v), b = $(e, t, d ? r * (v + .53 * y) : r * v, o * y - a * v), x = h.map((e) => {
				let n = e * i * (d ? 1 - .24 * v : (_ && g === 0 ? .44 : .68) + .32 * y), r = $(b, t + Dn / 2, n, d ? 0 : -Math.abs(n) * .43), a = g === u ? l > .85 ? 3 : 2 : g === 0 ? +(u === 1) : 2, o = R(r, s, v, .5 + .5 * e, c[a], l * (.62 + .36 * v), d ? v * .97 : v * .52, p), m = t + e * .74;
				return f.leafNormals.push(o, .66 * En(m), d ? .43 : 1.06 - .96 * v, .66 * Q(m)), o;
			});
			g && f.join(m, x, !1), m = x;
		}
	}
	function ne(e, t, n, r) {
		let i = R(e, 10, .5, .5, 0xffb342, 1, .36);
		f.leafNormals.push(i, En(t), .9, Q(t));
		let a = Array.from({ length: 15 }, (i, a) => {
			let o = a * l / 15, s = (a % 3 == 0 ? .36 : 1) * n, c = R($($(e, t + Dn / 2, s * En(o), s * Q(o)), t, s * .41, 0), 10, .5 + .26 * En(o), .5 + .24 * Q(o), r[a % 3 == 0 ? 2 : 3], 1.19, .36);
			return f.leafNormals.push(c, En(t), .55 + .35 * Q(o), Q(t)), c;
		});
		a.forEach((e, t) => f.index.push(i, a[(t + 1) % a.length], e));
	}
	let V = [
		0,
		-.028 * k,
		0
	], re = (t) => {
		let n = b ? .81 * Q(t * 11.6) - .28 * Q(t * 5) : e === "maple" ? -.87 * Q(t * 8.1) + .41 * t : e === "wisteria" ? .94 * Q(t * 10.3) - .28 * t : x ? -.72 * Q(t * 8.9) + .23 * Q(t * 15.2) : w ? .51 * Q(t * 5.2) : Q(t * 8.8), r = k * .078 * ee * n * Math.min(1, t * 5);
		return [
			k * g * t + r + k * (w ? .104 : 0) * t * t,
			k * t,
			.048 * k * ee * Q(t * 7 + P) * t
		];
	}, H = Math.max(.19, 1 - u.rise + v + (e === "lilac" ? .065 : 0)), U = w ? .84 : E ? .99 : T ? 1 : .89, ie = O ? 2 : n === 2 ? 4 : n === 1 ? 6 : D ? 13 : 10, ae = Array.from({ length: ie + 1 }, (e, t) => t ? re(U * t / ie) : V);
	if (z(ae, ae.map((e, t) => M * (E ? t === ie ? .18 : t === ie - 1 ? .77 : 1 - .19 * t / ie : w ? 1.1 - .37 * t / ie : (1 - .91 * t / ie) * (t === 0 ? 1.68 : t === 1 ? 1.12 : 1))), O ? 3 : n === 2 ? 5 : n === 1 ? 7 : D ? 14 : 11), !E && n < 2) {
		let t = n ? 4 : D ? 10 : 7;
		for (let r = 0; r < t; r++) {
			let i = P + r * l / t, a = M * (e === "lilac" ? 1.23 + .68 * j(r) : 2.6 + 2.2 * j(r)), o = $(re(.12), i, M * .56, 0), s = $(V, i, a * .34, k * .082), c = $(V, i + .21, a * .7, k * .047), u = $(V, i + .25, a, 0);
			z(n ? [
				o,
				s,
				u
			] : [
				o,
				s,
				c,
				u
			], n ? [
				M * .55,
				M * .43,
				.01
			] : [
				M * .56,
				M * .45,
				M * .23,
				.01
			], n ? 3 : 5), !n && r % 2 == 0 && B($(s, i, 0, M * .41), i + .26, a * .53, M * .55, M * .83, M * .06, 0, Mn, .76, 2);
		}
		if (b || a === "hero") {
			for (let e of [P, P + Dn]) {
				let t = ae.slice(0, -1).map((t, n) => $(t, e + n * .39, M * (.97 - .75 * n / ie), 0));
				z(t, t.map((e, t) => M * (.38 - .32 * t / ie)), n ? 3 : 6, 9855033);
			}
			let e = $(re(.19), 1.42, M * .94, 0), t = R(e, 10, .45, .45, 2428693, .41), r = Array.from({ length: 14 }, (t, n) => {
				let r = n * l / 14;
				return R($($(e, 1.42 + Dn / 2, M * .41 * En(r), M * .71 * Q(r)), 1.42, .12 * M, 0), 10, .5 + .3 * En(r), .5 + .3 * Q(r), 4793886, .65);
			});
			if (r.forEach((e, n) => f.index.push(t, e, r[(n + 1) % r.length])), !n) for (let e = 0; e < 4; e++) {
				let t = $(re(.12 + e * .048), .48 + e * .21, M * .86, 0);
				B(t, .63, M * .61, M * .46, M * .1, .12 * M, 0, Mn, .89, 2), B(t, .58, M * .27, M * .2, M * .91, 0, 7, Mn, 1.05, 3, !0);
			}
		}
	}
	if (n === 0 && !E && !w) for (let t = 0; t < (D ? 6 : 4); t++) {
		let n = t * 2.4 + P, r = ae.slice(0, Math.ceil(ie * .72)).map((e, r) => $(e, n + .38 * Q(r * .77 + t), M * (r === 0 ? 1.55 : (1 - .91 * r / ie) * .96), 0));
		z(r, r.map((e, t) => M * (.112 - .089 * t / r.length)), 3, e === "birch" ? 0xbcaa86 : x ? 9258307 : 0xab683f);
	}
	let oe = Math.max(3, u.n + h);
	if (E) {
		if (O || ne(ae[ie], 1.24, M * .59, Nn), !n) for (let e = 0; e < 9; e++) {
			let t = e * l / 9;
			for (let e = 1; e < 9; e++) {
				let n = $(ae[e], t, M * (1 - .19 * e / ie), 0);
				z([n, $(n, t, M * .24, M * .17)], [M * .065, .002], 3, 0xe3c570);
			}
		}
		for (let e = 0; e < Math.min(5, oe); e++) {
			let t = P + e * 2.4, r = re(.23 + .32 * j(e)), i = $(r, t, A * .76, .07 * k), a = $(i, t, A * .09, k * (.18 + .24 * j(77 + e))), o = $(a, t, 0, M * .41);
			O ? z([
				r,
				i,
				a,
				o
			], [
				M * .63,
				M * .67,
				M * .5,
				.02
			], 3) : (z([
				r,
				An(r, i, .65),
				i,
				An(i, a, .26),
				a,
				o
			], [
				M * .57,
				M * .56,
				M * .62,
				M * .61,
				M * .49,
				M * .14
			], n ? 6 : 12), ne(o, t, M * .39, Nn));
		}
	} else for (let t = 0; t < oe; t++) {
		let r = t / (oe - 1), s = P + t * (e === "maple" ? 2.71 : 2.397) + .48 * (j(t + 90) - .5), c = A * (1 - u.taper * r + .19 * Q(r * Dn)) * (.83 + .25 * j(80 + t)) * (a === "windswept" ? 1 + .35 * En(s) : 1), d = re(w ? U : H + r * (U - H)), p = k * (H + (.89 - H) * r + .054 + .139 * (j(t + 46) - .5)), m = $(d, s, c * (b ? .98 : e === "maple" ? .94 : .83), p - d[1]), h = $(An(d, m, .51), s + Dn / 2, c * (j(t + 62) - .5) * .32, (e === "maple" ? -.078 : -.036) * k), g = $(An(h, m, .56), s - .65, .069 * A, e === "wisteria" ? .044 * k : 0), _ = M * (.47 - .24 * r);
		if (w) {
			if (n < 2) {
				let e = Array.from({ length: n ? 4 : 7 }, (e, i) => {
					let a = i / (n ? 3 : 6);
					return $(d, s, A * (.69 + .38 * j(t)) * a, k * (.115 * Q(Dn * a) - (.28 - .4 * r) * a));
				});
				z(e, e.map((t, n) => M * .24 * (1 - n / e.length)), 3, 7963706), !n && t % 2 == 0 && z([
					d,
					$(d, s, M * .7, -M * .42),
					$(d, s, M * .76, -M * 1.32)
				], [
					M * .32,
					M * .73,
					M * .25
				], 7, 8868136);
			}
			B(d, s, A * (.69 + .38 * j(t)), A * .24, k * (.28 - .4 * r), k * .115, 8, N, 1, O ? 2 : n === 2 ? 4 : 8);
			continue;
		}
		if (O && !T) {
			let e = $(d, s - Dn / 2, _ * 1.12, 0), t = $(d, s + Dn / 2, _ * 1.12, 0), n = R(m, 10, .5, .89, u.bark, .72), r = R($(d, s, 0, _ * 1.45), 10, .4, .1, u.bark, .96);
			f.index.push(n, r, R(e, 10, .25, .2, u.bark, .69), n, R(t, 10, .76, .2, u.bark, .8), r);
		}
		if ((!O || T) && (n >= 2 ? z([
			d,
			h,
			m
		], [
			_,
			_ * .61,
			_ * .1
		], 3) : z([
			d,
			h,
			g,
			m
		], [
			_,
			_ * .72,
			_ * .47,
			_ * .16
		], n ? 4 : D ? 7 : 5)), T) {
			if (!O) for (let e of [-1, 1]) {
				let t = $(h, s + e, .18 * A, .08 * k);
				z([
					h,
					t,
					$(t, s + e * 1.7, A * .16, .056 * k)
				], [
					_ * .54,
					_ * .23,
					.012
				], n ? 3 : 5);
			}
			continue;
		}
		let v = A * (e === "cypress" ? .68 : .485) * (.93 + .22 * j(t + 52) - .17 * r), y = e === "cypress" ? 1.45 : x ? .81 : b ? .63 : .74, S = O ? 1 : n === 2 || n === 1 ? 2 : D ? 4 : 3;
		for (let i = 0; i < S; i++) {
			let a = s + i * 2.4 + .43 * j(t * 42 + i), o = i ? $(m, a, v * .62, v * (j(300 + t * 7 + i) - .58) * .92) : m;
			i && n < 2 && z([
				g,
				An(m, o, .38),
				o
			], [
				_ * .46,
				_ * .29,
				.012
			], n ? 3 : 4);
			let c = v * (i ? .74 : 1) * (O ? 1.15 : n === 2 ? 1.08 : 1);
			if (!n && i === 0) {
				let e = $(o, a, 0, c * y * .59);
				for (let t = 0; t < 3; t++) B(e, a + l * t / 3, c * .55, c * .39, c * .09, c * .073, u.tile, N, 1.13, 1);
			}
			let d = n === 4 ? 3 : n === 3 ? 4 : n === 2 ? i ? 3 : 4 : n === 1 ? i ? 4 : 5 : 7;
			for (let s = 0; s < d; s++) {
				let f = a + s * l / d + .31 * j(42 * t + 7 * i + s), p = (.78 + .23 * r + .29 * j(96 * t + s + i)) * (i ? .8 : 1) * (.9 + .16 * En(f + 1.96)), m = c * y * (.64 + .6 * j(31 * t + s)), h = $(o, f, 0, c * y * (.57 + .083 * En(f + t)));
				if (B(h, f, c * (.84 + .24 * j(48 * t + s)), c * (O ? .86 : n === 2 ? .73 : n === 1 ? .6 : .62), m, c * .18, u.tile, N, p, n === 0 ? 2 : 1), !n && i === 0 && s % 2 == 0) {
					let t = $(h, f, .69 * c, -m * .49);
					if (e === "apple" || x) {
						let t = c * (e === "apple" ? .28 : .19), n = $(h, f, c * .57, c * .097 - m * .49);
						z([o, n], [c * .032, c * .014], 3), ne(n, f, t * .86, e === "apple" ? Nn : N);
					} else B(t, f + .28, c * .54, c * .25, m * .52, c * .05, u.tile, N, p, 1);
				}
			}
		}
		if (u.pendant) {
			let i = e === "wisteria" || x, a = O ? 1 : n === 2 ? 2 : n ? 3 : 5;
			if (i || t % 2 == 0) for (let e = 0; e < a; e++) {
				let o = s + 1.17 * (e / (a - 1 || 1) - .5) * 2, c = $(m, o, v * (.46 + .31 * j(t * 9 + e)), 0), l = k * (x ? .079 + .048 * r : i ? .164 : .12) * (.68 + 1.33 * j(218 + t * 7 + e));
				if (B(c, o, l * .1, k * (O ? .068 : n === 2 ? .053 : .042), l, 0, i ? 6 : 7, u.pendant, .93, O ? 1 : n ? 2 : 4, !0), i && n < 2) for (let e = 0; e < (n ? 3 : 7); e++) {
					let t = .12 + e * (n ? .28 : .125), r = o + e * 2.4, i = $(c, o, l * .1 * (t + .53 * Q(Dn * t)), -l * t), a = k * (.026 - .013 * t);
					B($(i, r, 0, a * .8), r, a * 1.3, a, a * 1.65, 0, 12, u.pendant, .94 + .24 * t, 1, !0);
				}
			}
		}
		if (!n && (x || o && (i || e === "maple")) && (B($(m, s, .35 * v, -.14 * k), s, k * .019, k * .012, k * .013, 0, x ? 12 : 13, N, 1.1, 1, !1, !0), o)) for (let e = 0; e < 3; e++) B($(V, s + e, A * (.19 + .74 * j(t * 3 + e)), k * .031), s, .16, .11, 0, .023, 13, N, .92, 1);
	}
	let se = f.build();
	se.scale(1, k / se.boundingBox.max.y, 1);
	for (let e of [
		"treeMotion",
		"normal",
		"color"
	]) {
		let n = se.attributes[e], r = e === "normal", i = r ? 127 : 255, a = r ? new Int8Array(n.array.length) : new Uint8Array(n.array.length);
		for (let e = 0; e < a.length; e++) a[e] = Math.round(i * Math.max(r ? -1 : 0, Math.min(1, n.array[e])));
		se.setAttribute(e, new t(a, n.itemSize, !0));
	}
	return se;
}
function Rn(e, t, n, r, i = tt[(t % 8 + 8) % 8], a = !1, o = ct, s = !1) {
	let c = (r) => Ln(e, r, t, n, i, a, o, s), l = c(1);
	return [
		r ? l : c(0),
		l,
		c(2),
		c(3),
		c(4)
	];
}
// src/world/TreeCache.ts
function zn(e) {
	return {
		attributes: Object.entries(e.attributes).map(([e, t]) => [e, t.clone()]),
		index: e.index?.clone(),
		box: e.boundingBox?.clone(),
		sphere: e.boundingSphere?.clone()
	};
}
function Bn(e) {
	let t = new n();
	for (let [n, r] of e.attributes) t.setAttribute(n, r.clone());
	return e.index && t.setIndex(e.index.clone()), e.box && (t.boundingBox = e.box.clone()), e.sphere && (t.boundingSphere = e.sphere.clone()), t;
}
function Vn(e, t) {
	let n = /* @__PURE__ */ new Map();
	return e.map((e) => {
		let r = n.get(e);
		return r || n.set(e, r = t(e)), r;
	});
}
var Hn = class {
	generate;
	entries = /* @__PURE__ */ new Map();
	bytes = 0;
	constructor(e = Wt) {
		this.generate = e;
	}
	get(e, t, n, r) {
		let i = e + ":" + Number(t) + ":" + n + ":" + Number(r), a = this.entries.get(i), o;
		if (a) this.entries.delete(i), o = Vn(a.levels, Bn);
		else {
			o = this.generate(e, t, n, r);
			let i = 0;
			for (let e of new Set(o)) {
				for (let t of Object.values(e.attributes)) i += t.array.byteLength;
				i += e.index?.array.byteLength ?? 0;
			}
			a = {
				levels: Vn(o, zn),
				bytes: i
			}, this.bytes += i;
		}
		this.entries.set(i, a);
		let s = (r ? 6 : 16) * 1024 * 1024;
		for (let [e, t] of this.entries) {
			if (this.bytes <= s) break;
			this.bytes -= t.bytes, this.entries.delete(e);
		}
		return o;
	}
};
new Hn();
// src/world/FieldTrees.ts
var Un = [
	"mature",
	"slender",
	"broad",
	"mature",
	"dense",
	"mature"
], Wn = new Hn((e, t, n, r) => {
	if (e === "crownpine") throw Error("Crownpine is a settlement batch");
	let i = Ut(e, t, n), a = Un[n % Un.length], o = (r) => {
		let o = Ln(e, r, n, t, a, !1, !1, !0), s = o.boundingBox, c = i[0].boundingBox, l = (c.max.x - c.min.x + c.max.z - c.min.z) / (s.max.x - s.min.x + s.max.z - s.min.z), u = Math.min(1.17, Math.max(.76, l));
		return o.scale(u, c.max.y / s.max.y, u);
	}, s = o(1);
	return [
		r ? s : o(0),
		s,
		...i
	];
});
function Gn(e, t, n, r, i = !1) {
	return i || e === "apple" || e === "lilac" || e === "cherry" ? Rn(e, t, n, r, "mature", !1, !1, !0) : Wn.get(e, n, t, r);
}
export { g as CoverField, c as VegLod, et as botanicalIds, Gn as fieldLevels, Ke as isNeedle };

export {s as WindMesh,e as WindThree};

                                                                                            

// Remember only the active high-water mark. A batch may be culled through
// several repacks, so preserve any pending GPU range until Three consumes it.
const packed = new WeakMap                                        ()
export function queueCampInstances(attr                          , count        ) {
  const a = attr.array                
  const end = count * attr.itemSize
  if (!end) return
  let previous = packed.get(attr)
  let first = 0, last = end
  if (previous) {
    const limit = Math.min(previous.length, end)
    while (first < limit && previous[first] === a[first]) first++
    if (first === end) return
    if (limit === end) while (last > first && previous[last-1] === a[last-1]) last--
  }
  if (!previous || previous.length < end) {
    previous = a.slice(0, end)
    packed.set(attr, previous)
  } else previous.set(a.subarray(first, last), first)
  for (const range of attr.updateRanges) {
    first = Math.min(first, range.start)
    last = Math.max(last, range.start + range.count)
  }
  attr.clearUpdateRanges()
  attr.addUpdateRange(first, last-first)
  attr.needsUpdate = true
}

// The permanent sector bound is map-sized. For sparse fields test actual
// occupants per pass, keeping the distance culler's cached sphere untouched.
export function campCoverVisible(mesh               , frustum                                   , scratch        ) {
  if (mesh.count > 64 || !mesh.geometry.boundingSphere) return true
  const g = mesh.geometry.boundingSphere
  const radius = g.radius + g.center.length()
  const a = mesh.instanceMatrix.array
  for (let i=0; i<mesh.count*16; i+=16) {
    // Upper bound on scale including terrain shear. Allow extra wind motion.
    const scale = Math.sqrt(a[i]**2+a[i+1]**2+a[i+2]**2+a[i+5]**2+a[i+8]**2+a[i+9]**2+a[i+10]**2)
    scratch.center.fromArray(a, i+12)
    scratch.radius = radius*scale + 1.2
    scratch.applyMatrix4(mesh.matrixWorld)
    if (frustum.intersectsSphere(scratch)) return true
  }
  return false
}

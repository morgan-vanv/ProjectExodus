// The observatory is a white split shell on a brick drum. Its shutter, lens,
// ribs and barrel turn on one bearing. The glazed library stays on the ground.
GEO.observatory = new THREE.SphereGeometry(1, 18, 7, Math.PI / 2 + 0.2, Math.PI * 2 - 0.4, 0, Math.PI / 2);
function observatory(v) {
  const { g } = v,
    p = DIORAMA,
    x = -0.105,
    z = 0.02;
  part(g, 'drum', p.slate, 0.434, 0.075, 0.434, x, 0.039, z);
  part(g, 'drum', 0xbf7650, 0.36, 0.305, 0.36, x, 0.214, z);
  part(g, 'drum', p.chalk, 0.39, 0.046, 0.39, x, 0.367, z);
  part(g, 'cyl', p.patina, 0.377, 0.036, 0.377, x, 0.408, z);
  // Recesses remain dark when the crew leaves.
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      c = Math.cos(a),
      s = Math.sin(a);
    const windowPart = (material, w, h, r) => {
      const pane = part(g, 'box', material, w, h, 0.02, x + r * s, 0.227, z + r * c);
      pane.rotation.y = a;
      return pane;
    };
    windowPart(p.tar, 0.108, 0.151, 0.346);
    windowPart(glow(p.ember), 0.076, 0.116, 0.359).castShadow = false;
    windowPart(p.cedar, 0.012, 0.13, 0.372);
  }
  const turret = (v.azimuth = new THREE.Group());
  g.add(turret);
  turret.position.set(x, 0.43, z);
  part(turret, 'dome', p.tar, 0.317, 0.319, 0.317, 0, 0, 0);
  part(turret, 'observatory', p.enamel, 0.351, 0.351, 0.351, 0, 0, 0);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const arch = k => [sign * 0.072 * Math.cos(k), 0.352 * Math.sin(k), 0.346 * Math.cos(k)];
      beam(turret, p.zinc, ...arch((i * Math.PI) / 10), ...arch(((i + 1) * Math.PI) / 10), 0.017);
    }
  }
  function optic(col, r, len, h) {
    const tube = part(turret, 'cyl', col, r, len, r, 0, h * 0.6, h * 0.8);
    tube.rotation.x = Math.atan2(0.8, 0.6);
  }
  optic(p.slate, 0.054, 0.36, 0.35);
  optic(p.copper, 0.068, 0.058, 0.534);
  optic(0x175361, 0.056, 0.013, 0.568);
  optic(p.ice, 0.028, 0.007, 0.577);
  bake(turret, [], true);
  const put = seat(g, 0.376, -0.095, 0);
  put('chamfer', p.linen, 0.29, 0.25, 0.46, 0, 0.125, 0);
  put('hip', p.patina, 0.37, 0.139, 0.53, 0, 0.25, 0);
  put('box', p.pine, 0.11, 0.19, 0.023, 0, 0.097, 0.227);
  put('box', p.chalk, 0.19, 0.027, 0.084, 0, 0.213, 0.25);
  for (const offset of [-0.13, 0, 0.13]) put('box', glow(p.ember), 0.022, 0.101, 0.065, 0.146, 0.146, offset).castShadow = false;
  for (let i = 0; i < 3; i++) put('chamfer', i === 1 ? p.sandstone : p.linen, 0.16, 0.026, 0.064, 0.01 * i, 0.012, 0.29 + i * 0.088);
  for (let i = 0; i < 4; i++) {
    const a = i * 0.3 + 0.04,
      y = 0.07 + (i % 2) * 0.034;
    part(g, 'rock', i % 2 ? 0x628535 : 0x86aa44, 0.094, y, 0.086, -0.57 * Math.cos(a), y * 0.78, -0.48 * Math.sin(a));
    part(g, 'puff', i % 2 ? 0xf2c85b : 0xffebcd, 0.026, 0.022, 0.029, -0.57 * Math.cos(a), y * 1.73, -0.48 * Math.sin(a));
  }
}

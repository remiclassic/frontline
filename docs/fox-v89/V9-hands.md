# V9 character plan · Hands and gloves

This is an additive, isolated study for the V8.9 fox. Keep all other character work in place. Gameplay promotion awaits approval.

[Open the left hand](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v89&hands=v9&detail=hand). Freeze a motion and switch **V9 · Hand study** on and off. Select Right hand to inspect its mirror. The lab swaps the geometry and joint transforms for the draw and restores the incoming rig afterward. The full-detail idle character goes from 51,921 to 53,849 triangles.

## Anatomy review

[Idle comparison](v9-idle.jpg) · [Clay and joints](v9-form.jpg) · [Grips](v9-grip.jpg)

Read each row as left baseline, left study, right baseline, right study. The lab captures use the character's leather atlas. The isolated diagnostic renders use the same skinned vertices with simple lighting, vertex colour, neutral clay or a wireframe and bone overlay. The grip fixtures are 24 mm cylinders aligned separately to the V9 wrap, support and ladder poses, then held fixed for both versions. These fixtures are diagnostic props. The pinch uses the small-object grip pose without an object.

## Motion review

- [Idle, rifle, pistol, ladder](v9-clips1.jpg)
- [Ironwing glide, reload, pickup, swim](v9-clips2.jpg)
- [Walk, sprint, sword attack, shield dash](v9-clips3.jpg)
- [Throw, climb up, driving, supplies](v9-clips4.jpg)

The comparison pairs use a frozen lab frame per motion. Hands and props can obstruct each other. A clip alone cannot establish surface contact throughout the animation. Sword and shield clips are unarmed here. The drive study exercises the vehicle pose. The pickup study exercises the gathering motion.

## Before gameplay promotion

- Review the thumb pad, web, leather compression, cuff clearance and pinch in motion.
- Check actual equipped sword, shield, bow, mechanical mount controls, cooking tools, gathering props and ledge contact. Review both sides of trigger, reload, ladder and Ironwing contacts throughout the cycle.
- Test the full range of character sizes and detail levels, plus animation blends and object intersections. No production sockets or first-person hands were changed.
- Run tests/foxHandV9.test.ts for the closed mesh, skinning, release poses and clearance to the sample cylinders. The fixtures check the closest surface to each axis and cannot certify contact for every digit.

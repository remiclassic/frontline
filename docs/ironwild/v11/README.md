# Ironwild V11 · Live weapon finishes

[Play a full duel](http://127.0.0.1:5298/ironwild.html?duel&rabbit=shield&otter=axe) · [Rabbit spear](http://127.0.0.1:5298/ironwild.html?duel&rabbit=spear&otter=daggers&winner=rabbit&speed=0.25&view=Side) · [Otter maul](http://127.0.0.1:5298/ironwild.html?duel&rabbit=shield&otter=maul&winner=otter&speed=0.25&view=Contact&at=contact)

Select equipment independently for the rabbit and the otter. In Full duel you control the rabbit. The adaptive rival can earn the same finishes. A lethal strike commits the pair and the final point of damage, hit cue and score resolve once at the weapon's contact frame. In a scripted opening the losing fighter starts with one health. Use Entry, Contact, Landing and the frame buttons to review. Switching to Restore Protector returns to the original six moves.

The development Arsenal variant shares the Lists combat rules and uses lab-only timing and reach for spear, daggers and unarmed. Its H and L attacks use grounded overheads and it has no intermediate knockdowns. The original Protector duel retains leaps and knockdowns. Production networking and damage rules are unchanged.

## Evidence

- [All 16 impact frames](impact-webgpu.jpg) and [browser review](QA.md) cover both winners, eight weapons, matched loadouts and five camera angles. [WebGPU replays](review-webgpu.md) and [WebGL2 replays](review-webgl.md) include per-move frame sheets.
- [Full-health input capture](interactive.jpg) and [controls trace](controls.json) show a keyboard-driven fight, automatic opponent finish and scripted frame controls. Two adaptive simulations also test a full-health victory for each side.
- [Pass one](pass1/tests.log) and [pass two](pass2/tests.log) each passed 281 tests in 28 files. The [128 scripted pairings](pass2/combinations.json) cover 8 × 8 loadout combinations and both winners. Each had one scoring knockout and one impact. The largest measured contact marker error was 0.221 mm. These simulations check marker error and the separately rendered browser checks sample mesh surfaces. Neither establishes continuous collision clearance for every limb and weapon between frames.

The first bridge reversed the receiver's heading on alternating frames. Resetting the rotation before yaw sampling, solving ankles from their actual lengths and staging the footfalls brought the worst boot movement in the scripted entries from 62.6 cm to 6.22 cm per 60 Hz sample. Torso and equipment orientation are blended around the moving wrists. The handoff keeps both paws seated on heavy handles, and the dropped weapons track their own ground clearance.

The checkpoint is a source and evidence overlay for this workspace. It requires the existing engine and assets. The V10 archive remains available for rollback. No deployment or new videos.

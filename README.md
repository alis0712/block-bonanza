# BLOCK BONANZA

A silly, splashy falling-block puzzler built for phones. Pure HTML5 canvas + Web Audio, no dependencies.

**Play:** https://alis0712.github.io/block-bonanza/

On iPhone: open the link in Safari, tap **Share → Add to Home Screen** to launch it fullscreen like an app.

## Start screen
The game opens on a wacky vaporwave sunset start screen: a striped retro sun over a neon grid, palm silhouettes, a
marble bust in shades, spinning 3D blocks and googly-eyed bouncing blocks under a squash-and-stretch logo.
The first tap turns sound on and starts the start-screen theme, **SUNSET BOING** (an original 112 BPM future-funk loop,
`music/start-00.b64`). The second tap slides into the main menu while the theme crossfades into the menu music.
With sound off, one tap goes straight to the menu. `?stage=N` (1–17) starts that stage immediately. `?unlock=all` opens every stage in the stage select for this visit only.

## Controls
- **Tap**: rotate
- **Swipe left/right**: move (keep dragging to slide cell by cell)
- **Swipe down**: soft drop, **fast flick down**: hard drop
- On-screen buttons at the bottom (toggle in Pause menu)
- Keyboard: ← → move, ↑/X rotate, Z rotate back, ↓ soft drop, Space hard drop, P pause, M mute, N music

## How it plays
Each falling piece is one of the 7 classic shapes, but every block has its own color
(blue circle, yellow triangle, pink diamond, teal plus, plus orange star from stage 9, so colors stay readable for colorblind players). Cells and blocks are round bubbles (v28).
Rows never clear. After a piece lands, **4 or more blocks of one color in a straight line pop**: across, up-and-down, or either diagonal, anywhere on the board (v28; before v28 any touching group of 4 popped). Rainbow blocks are wild inside a line.
Blocks above fall down (and bounce as they land), and new lines set off **CHAIN x2, x3...** combos. A line of 6 or more is a **MEGA POP!** (with a brief slow-mo). Crossing lines (a cross, L or X) pop together and each shared block adds a $30 bonus.
Only pops pay: pairs and 3s do nothing, and dropping a piece (soft or hard) adds no cash. Hard drops and very fast soft drops leave a fire trail.

Scoring is shown in dollars ($10 per popped block plus $20 for each block past 4 in a line, plus the crossing bonus, times chain multiplier, times level). Big gains rain coins and MEGA POP / COMEBACK ring the cash register.
Pop 50 blocks to level up (faster gravity). Pop 150 to reach the next stage, and each stage adds a twist:

1. **Tropical Tides**: just colors. Sunny ocean with gentle rolling wave layers, shimmering sun reflections, foam and little splashes lapping the island shore, rising bubbles, swaying palms, jumping fish, seagulls
2. **Sewer Lair**: rainbow wildcard blocks match any color. Murky water with slow current streaks, ripples where drips land, bubbles that surface and pop, flickering lamps, and a gently bobbing alligator whose eyes blink in the water
3. **Neo Metropolis**: steel girder blocks in pieces and rising from below. They break only when a match pops next to them. Parallax skyline, holo billboards, flying cars
   - **Stage 3 boss: Sunny the Surfer** (v16). When stage 3's 150 pops are done, a laid-back Golden Coast surfer dude takes over the sky: shaggy sun-bleached hair, shades, zinc on his nose, tank top and board shorts, **actually surfing** the whole fight (v18): he rides and carves back and forth on his board behind the playfield, bobbing and crouching with his arms out for balance and a spray trail, at the Golden Coast Pier under a **vaporwave sunset** (v29: a gold pier, golden sky and water highlights, and a huge cartoon setting sun with a smiling face that blinks every few seconds — still striped and wacky, sitting beside the board so it stays in view on phones; ferris wheel, roller coaster, palms, lifeguard tower, seagulls, beach umbrella). He has 150 HP (about a minute) and a slow California drawl (his original synthesized voice): "Duuude! Surf's up!", a chill "heh heh... duuude", a stoked "Whoa-ho-ho! Gnarly!" and "Hang loose, bro!" (he throws a shaka, his mouth moves with every syllable). Every quarter of his health (once each) a big wave curls in and crashes over him: he wipes out (tumbles, the board flips), yells an escalating line ("Whoa! Gnarly, dude!", "Gnaaarly... bro!", "Totally gnarly wipeout!"), paddles back and pops up surfing again. At 0 a final wave knocks him off: "Wipeout! Glub... glub...", he sinks cartoonishly (bubbles, his board floating alone, a hand waving bye-bye) to a sad-trombone *womp womp (womp wommmp)*, all original synthesis. Every 20 s (never faster) a gentle wave nudges the falling piece one column or a beach ball drops in and becomes a normal block. Beat him for a **$5,000 bonus**, then stage 4 starts. His own future-funk track: *Golden Coast Swell* (steel-drum hook, surf wash, gulls).
     - **Chase (v23).** You flee out to sea in the boat while Sunny surfs after you, carving and closing in. He launches off the wave lip into aerials every ~6.5 s and on every taunt, rotating between a backflip, a frontflip and a 360 spin, and leaves a spray trail. At 75/50/25% a big wave wipes him out ("gnarly" lines), then he paddles back and resumes the chase. Defeat keeps the drown and womp-womp. The sea is now simulated: four directional wave trains with sharpened crests and swell sets that build and break, drawn in perspective rows. It has depth shading, sunset crest highlights and foam on breaking crests, and is rendered at reduced resolution for phones. Difficulty is unchanged.
     - **Side-on on a head-on board (v26).** The board still points at your outboard, but Sunny stands on it like a real surfer: body side-on, back foot up the deck, front foot by the nose, knees bent, leading arm out low and trailing arm up, head turned to the camera. Limbs are thicker with dark outlines and mitten hands so they read over the sunset water; the deck is longer and the waterline lower so foam never hides his legs or the nose. Paddling shows both arms stroking.
     - **Head-on stance (v25).** Sunny charges straight at your boat's outboard: the board is seen nose-on (foreshortened, stringer and rails toward the camera), he stands facing you with knees bent and arms out, leaning left/right as he carves, with bow spray off both rails. Aerials read from the front: a backflip tumbles toward/away from you, a rodeo barrel-rolls, a 360 turns him around. Wipeouts tumble, he paddles back prone straight at you, then pops up. Flips still lift clear of the board and ease out if a wave hits mid-trick.
4. **Storm Planet**: a storm rock row surges up every 20 s ("STORM SURGE!"). It breaks only when a match pops next to it. Two moons, howling wind, lightning with delayed thunder
5. **Event Horizon**: 5 colors and gravity distortion. Space warps and settled blocks swap colors. Black hole with a spinning accretion disk and stars being spaghettified
6. **Deep Sea Abyss**: dim blocks sit dark in the deep and can't match until a pop next to them lights them up. Glowing anglerfish, jellyfish, god rays, caustics and marine snow
   - **Stage 6 boss: Gazza the Gator** (v16). At the end of stage 6 a big croc-dude in aviator sunnies and a bush hat with swinging corks rises out of an outback billabong at dusk (red mesa, ghost gums, lily pads, fireflies). He has 240 HP (about a minute and a half) and a deep, gravelly Aussie voice: "G'day, mate!", a "hur hur hurr" chuckle, "Ha-ha-haaa! Crikey!" (his jaw snaps open on every syllable, he gives you a thumbs-up). Quarter-health lines: "Crikey!", "Strewth!", "Fair dinkum, mate!", and at 0 "Strewth... I'm cactus, mate!". Every 22 s (never faster) his tail splashes murky (dim) blocks onto low columns, or murky water washes over the bottom rows for a few seconds (see-through). Beat him for a **$10,000 bonus**, then stage 7 starts. His track: *Billabong Boogie* (marimba hook, didgeridoo-style drone, frogs).
     - **Underwater stalk (v22).** He chases submerged: only his eyes, sunnies and hat break the surface, and his dark body shows through the murky water with bubbles. Before each attack, a thicker bubble trail, a V-ripple and a low two-note pulse that speeds up give the warning. He surges up with a splash to bite, then dives back under. Every third bite he spits out an old boot. The boat sits lower in the water as it loses chunks. Beaten, he sinks to the bottom and his sunnies float up and bob on the surface. All of this is cosmetic; difficulty is unchanged.
     - **Chase sequence (v21.1).** You flee down the billabong in a little tinny (BONANZA II) while Gazza swims after you, with water, lily pads and reeds streaming past. Every few seconds he lunges and chews a chunk out of the boat ("TASTY!" / "MMM, TASTY, MATE!"). At 75/50/25% he bites the anchor, the outboard and then the cleat; a tooth snaps off with a metal clank and he yells "CRIKEY, ME TOOTH!", "STREWTH! ME FANG!" and "OI! ME CHOMPERS, MATE!". One last bite on the outboard knocks out every remaining tooth: "STREWTH... NO TEETH... I GIVE UP, MATE!" Then he drifts back and sinks away. Boat damage is cosmetic only and the hazards keep their fixed pace. He uses his original synthesized voice and keeps his sunnies and the dusk look. Preview: `audio-previews/gazza-chase-voices.mp3`.
   - Both mid-bosses mirror the vampire (health bar with quarter marks, taunts picked for the moment and never more than once every 7 s, a portrait in the side column) but are easier: the speed never goes up during the fight and the hazard timer is fixed. Pops made during a mid-boss don't count towards the next stage, so no stage is skipped. When you win (v17), the boss theme rises into its next bar line and the next stage's track crossfades in right on that bar; the next stage (banner, backdrop and twist) starts at that same moment.
7. **Crystal Caverns**: frozen blocks need two pops next to them (the ice cracks, then shatters). Sparkling crystal clusters, dripping stalactites and pool ripples
8. **Clockwork Factory**: a conveyor row near the bottom slides one step every few seconds (arrows warn first, direction flips now and then). Meshing gears, steam vents, pistons and a pressure gauge
9. **Haunted Forest**: drifting fog briefly hides part of the board. Twisted trees, blinking eyes in the dark, wisps, and a path leading to the tomb
10. **Tomorrow Park**: a retrofuturistic 1950s/60s theme park. Chrome rocket rides, a monorail, googie roofs, a ringed planet and a little robot. Every so often an atomic spark swaps one block's color.
11. **Sunken Sixties**: pastel vaporwave under the sea. A sunken diner, boomerang colonnade, bubbles, jellyfish, light rays and a grid on the seafloor. A lazy current nudges the falling piece one column.
12. **Solaris Keep**: a medieval castle at sunset, torches, banners, towers and a moat. Solaris, a knight in the background (not a boss), offers short warm advice in a British-leaning synthesized voice, with the line written in a speech bubble. The lines are spaced well apart. Now and then a single loose stone drops in.
13. **Vampire's Tomb (FINAL BOSS)**: Count Blockula watches from his tomb. Every pop drains his health bar (chains hit harder); bat swarms now and then drop spider webs that tear when a match pops next to them. Blood moon, lightning, spiders, bats and jack-o'-lanterns. Behind the board the giant Count **laughs** (head thrown back, fangs, claws up, glowing eyes, a synthesized laugh) every 10-15 seconds, when a bat swarm comes and when your stack tops out (never more than once every 7 seconds). He has three laughs picked for the moment: a smug closed-mouth chuckle when idle, the full maniacal cackle (a rising "heh-heh-heh" build-up, a gasp, a swooping "MWAH", speeding-up then slowing "HA"s, a huge raspy "HAAAA", a delighted wheeze and a sigh) for bat swarms and top-outs, and a low gloating "hoo-hoo-hoo... HA-HA-HAAA... mmm" after HE'S FURIOUS!; his jaw opens on every syllable. Every quarter of his health (75%, 50%, 25%) he yells a sillier **"OUCH!"** (flinch, red flash, shaking health bar, floating OUCH text; each fires exactly once) and at 0 he lets out a big dying "NOOOO... AARGH!". All the voices are synthesized in the browser, no recordings. The tomb crawls with spiders: dangling plain, black-widow, fuzzy and daddy-long-legs spiders, a hairy tarantula on the mausoleum, a glowing-eyed spider in the cobweb, tiny scurriers and a hopping jumping spider (fewer with Particles: Low). Drain his health to **WIN**: a victory screen, a **$25,000 victory bonus** banked into your wallet, and a high score entry

The boss doesn't get meaner as he weakens beyond one gentle step (bat swarms come a little more often below 35%), and gravity levels off in the late stages so a steady player can reach and beat him.

**Danger zone + COMEBACK!** When the stack climbs into the top rows the board glows red, an alarm sounds and the music
switches into an alarm layer. Get back below the safe line after at least 3 seconds in danger and you earn a **COMEBACK!**:
a synth-brass fanfare that lands on the beat, a green/cyan burst and a **$500 x level** bonus, then the normal track fades back in.

## v28 additions
- **Tutorial**: the first game starts with 4 guided drops (pairs/3s don't pay, a horizontal 4, a vertical 4, a diagonal 4). SKIP any time; replay it from OPTIONS. `?tut=1` forces it.
- **Daily challenge** (title screen): everyone gets the same pieces each day (seeded by date). Your streak counts consecutive days played.
- **Stats & awards** (title screen): lifetime stats plus 14 achievements that pay cash into your wallet.
- **Options**: VOICES slider (boss voices), REDUCE MOTION (no bounce, trails, shake or slow-mo), HAPTICS OFF/LOW/MED/HIGH, COLORBLIND patterns, REPLAY TUTORIAL, RESTORE PURCHASES.
- **Ads**: FREE edition shows one skippable "Go FULL" card at game over, never during play or bosses. FULL has no ads.
- **Auto low detail**: if frames get slow during play, particles drop to LOW automatically.
- **Difficulty (rebalanced for the line rule)**: 3 colors in stages 1-3, 4 in stages 4-8, 5 from stage 9 on. Gravity starts at 1.07 s per row (6% faster per level for the first 5 levels, then 8%), 6% faster from stage 8, never faster than 0.17 s (0.15 s from stage 8, 0.14 s on stages 10-12). The vampire fight keeps a 0.15 s floor. Boss fights keep a flat speed. Boss HP: Sunny 150, Gazza 170, Vampire 260.

## v29 additions
- **Golden Coast Pier**: Sunny's stage is no longer named for a real pier. The backdrop is a gold pier under a warm vaporwave sky, with golden water highlights and a cartoon setting sun that smiles and blinks every few seconds (eyes stay open when Reduce Motion is on).
- **Themed board frames** (playfield stays a 10×20 grid of round cells): Tropical Tides wave curl, Sewer Lair pipe, Neo Metropolis neon octagon, Sunny surfboard, Storm Planet lightning bolt, Event Horizon gravity warp, Deep Sea Abyss porthole, Gazza swamp log, Crystal Caverns crystal shard, Clockwork Factory gear, Haunted Forest gnarled vine, Tomorrow Park atomic orbit, Sunken Sixties bubble dome, Solaris Keep battlement, Vampire's Tomb gothic coffin. Frame wiggles freeze when Reduce Motion is on.

## v67 additions
- Phones keep a steadier frame rate. The canvas stays near 2x, button glows and wobble strips get cheaper when frames stay slow, and mobile draws fewer rain blocks. The title rotation now includes "Optimized for mobile play".
- `game.js` is cache-busted to `v=67`.

## v66 additions
- Pop is gone from the music shop. A saved `pop` choice, or `?music=pop`, falls back to vaporwave. The shop now offers Vaporwave, Indie Rock, and Techno.
- `game.js` is cache-busted to `v=66`.

## v65 additions
- Classical is gone from the music shop. A saved `classical` choice, or `?music=classical`, falls back to vaporwave.
- Techno is a shop option again, and `?music=techno` plays it for the visit. The title, the menu, and all 17 stages each have their own electropop song. Boss stages are their own files, louder and harder than the stage before them.
- The songs are Kevin MacLeod recordings, CC BY, instrumental. Credits are on the Music tab and in `music/GENRE-LICENSES.md`.
- `game.js` is cache-busted to `v=65`.

## v64 additions
- Sunny's fight no longer uses the organ loop. It is Valentin Sosnitskiy's electric guitar, bass and drums. The chorus arrives at 0:13. Neo Metropolis still plays rock-s03.
- `game.js` is cache-busted to `v=64`.

## v63 additions
- Sunny's boss stage has its own rock song, BaDoink's Purple Rock Loop at 150 BPM. Neo Metropolis still plays rock-s03. The chorus arrives at 0:17.
- `game.js` is cache-busted to `v=63`.

## v60 additions
- Computer-generated and text-to-speech voices are gone. Bosses and Solaris use wordless human recordings: laughs, grunts, growls, a hiss and a shriek. Nothing they play says a word. The vampire's spoken whisper was dropped because the words could be made out.
- `game.js` is cache-busted to `v=62`.

## v59 additions
- The vampire makes extra sounds during his fight: a hiss, a breathy growl, a whisper, a short laugh, and a scream when he attacks or gets hit. They are performed recordings, panned to his side of the screen. His old lines and the boss music are unchanged.
- `game.js` is cache-busted to `v=59`.

## v58 additions
- The rock menu is still BaDoink's distorted-guitar, bass and drum riff. The sung part is gone. Loudness stays about -12.5 LUFS, and the title and the stages are unchanged.
- `game.js` is cache-busted to `v=58`.

## v57 additions
- Seventeen stages. Each boss comes right after its own world: Neo Metropolis then Sunny, Deep Sea Abyss then Gazza, Sunken Sixties then Maw, Vampire's Tomb then the vampire. The stage select numbers them 1–17 and marks the four boss stages with a star.
- No new music. Sunny still plays `rock-s03`, Gazza `rock-s06`, Maw `rock-s11`, and the vampire `rock-s13`. The regular stage in front of each boss plays that same file. Every other stage keeps the track it already had. The title and the menu are unchanged.
- An old save's unlocked stage moves forward with the new numbering, once. Beating a boss on the old map still counts. `?stage=N` uses 1–17. `?boss=` and `?unlock=all` still work.
- `game.js` is cache-busted to `v=57`.

## v56 additions
- The rock menu is a loud distorted-guitar, bass and drum riff at 140 BPM (BaDoink). The clean indie loop is gone. The title screen and every stage are unchanged.
- `game.js` is cache-busted to `v=56`.

## v55 additions
- The rock menu is a bright 125 BPM indie guitar and drum hook (Johnmode, CC BY). The title screen and every stage are unchanged.
- `game.js` is cache-busted to `v=55`.

## v54 additions
- Stage 1 is a new grunge bed: thick low distorted guitar, bass and drums, with a quieter verse, a loud chorus at 0:30, a breakdown, a lead section and a bigger final chorus. The title screen is unchanged. The menu has its own laid-back rock track.
- `game.js` is cache-busted to `v=54`.

## v53 additions
- Each stage has its own rock song, from a different full-band recording. The title screen and the main menu are still the v52 tracks. Choruses land at different times (the sunny boss starts on the chorus; the storm and the haunted forest wait past half a minute).
- Stage ambience while a bought genre plays is 0.45 of normal, about 7 dB down, so waves and the other beds stay audible under the music.
- `game.js` is cache-busted to `v=53`.

## v52 additions
- The rock beds are one guitar phrase and one drum groove on a shared grid, instead of several players at several tempos. Guitar notes land within 15 ms of the kit's 16th-note grid (91% of them; the 90th percentile is 14.5 ms). v51's choruses were 22–47 ms off that grid, and only 16–43% of the guitar notes were inside 15 ms. Leads, bass and a second guitar that would not lock were left out. The menu is 128 BPM, the murk beds 132, the vampire 136, the title and the sunny stages 140, drive 146, Sunny and Gazza 148.
- While rock (or any bought genre) is the music, stage ambience drops to 0.18 of its normal level, about 15 dB. Waves and the other beds sit behind the song. Gameplay sound effects are not ducked.
- `game.js` is cache-busted to `v=52`.

## v51 additions
- Stage 1 was only the kit on a phone because that guitar lived under 400 Hz. Every rock bed now keeps the guitars above the snare in the band a speaker can play. The shore song (stages 1, 7 and 10) and the menu each have a repeating lead hook, a second guitar, a bass line, and an answer lick, and each section uses a different slice of the performance.
- `game.js` is cache-busted to `v=51`.

## v50 additions
- The rock beds are full songs now: a quiet opening, a verse, a louder chorus with a lead hook, a breakdown, a solo, and a bigger final chorus. They are mastered near the vaporwave loops and played at the same music-bus gain, so they sit with the rest of the soundtrack. Sunny, Gazza, Maw and the vampire each get their own bed. No singing. The reference note is `music/EVERYONE-ALIVE.md`.
- `game.js` is cache-busted to `v=50`.

## v49 additions
- Indie rock, once bought and selected, replaces the vaporwave bed on the start splash, the main menu, the stage map, the store, and every stage. There are six played beds, not one loop: a title riff, a slower menu, a bright stage, a murky stage, a driving stage, and one heavier faster bed for all four bosses. Pop, classical and techno are still the single tracks they already were, and they still play only during a game.
- `?music=rock` selects rock and the full edition for this visit only. It does not write the wallet, stage progress or scores, and it combines with `?stage=N`, `?boss=` and `?unlock=all`.
- `game.js` is cache-busted to `v=49`.

## v48 additions
- Indie rock is no longer a grid of single guitar notes. It is an arrangement of people playing: a fuzz-pedal guitar performance, a low-tuned chugged riff, a Gretsch drum-kit groove, and a bass riff. All four are CC0. The guitars and the kit are in front. Pop, classical, techno, prices, the lock and saves are unchanged. Credits are on the Music tab.
- `game.js` is cache-busted to `v=48`.

## v47 additions
- Indie rock no longer uses a soundfont guitar through a fuzz, or any synth notes. The guitars are recordings of a Fender electric guitar played through an amplifier (FreePats Distorted #2, CC0). The kit is a close-miked acoustic drum kit (MuldjordKit, CC BY 4.0). The bass is a picked Yamaha (CC0). Guitars and drums sit in front; the bass sits under them. The song is still an original fast instrumental. Pop, classical, techno, prices, the lock and saves are unchanged.
- `game.js` is cache-busted to `v=47`.

## v46 additions
- The rock bed was rebuilt. The old one held distorted fifths with no gap, and that drone read as bagpipes. Rhythm guitars are now FluidR3's muted and clean electric programs (real plucked notes), fuzzed afterwards, with a rest between every stab. The lead is a single guitar note doubled at the octave. A few short synth stabs show up in one chorus only. Pop, classical, techno, prices, the lock and saves are unchanged.
- `game.js` is cache-busted to `v=46`.

## v45 additions
- Indie rock, pop and classical in the music shop are recorded-instrument tracks, not the synth bed. Rock is an original fast pop-punk instrumental (distorted guitars, pick bass, acoustic kit). Pop is an original piano-and-guitar song with a kit and claps. Classical is an original allegro for strings, piano, flute, oboe and horn, with no drums. They were rendered offline with FluidR3_GM (MIT, Frank Wen) and they loop. Techno vaporwave is still the synth. Prices, the full-version lock and saves are unchanged.
- The rendered files lazy-load the first time that genre is selected. Licenses are in `music/GENRE-LICENSES.md`.
- `game.js` is cache-busted to `v=45`.

## v44 additions
- Boss test links (`?boss=`) no longer write stage progress or the wallet. Beating Maw now pays the Reeled In award, the same way Sunny and Gazza do.
- Maw keeps his growls and adds a roar when he swims in, a quiet glide with bubble bloops while he drifts, a slap on the tentacle nudge, bubbles on the ink drop, a hurt snarl on a big hit, an angry roar at each quarter, and bubbles after the defeat roar. All sines, no noise.
- The store has a Music tab. Vaporwave (the per-stage soundtrack) is free. Indie rock ($8,000), pop ($12,000), classical ($18,000) and techno vapor ($15,000) can be bought with in-game cash only after the full version is owned. The free edition sees them locked. Menus keep their own beds. The choice is saved.
- `game.js` is cache-busted to `v=44`.

## v43 additions
- Maw drifts across the Sunken Sixties skyline on a smooth path, and now and then swims closer (larger, a little brighter, out to the edges) before fading back into the distance. Where he crosses the board he turns faint, so the blocks stay readable. Reduce Motion holds him still.
- The brass-helmet divers walk the scaffold, climb between weld points, and one rides the crane.
- Welding is a short spark burst (orange and white sparks, a blue arc) and a quiet sine crackle, occasional, with no noise bed. It sits well under the music and the growls.
- `game.js` is cache-busted to `v=43`.

## v42 additions
- Stage 11, Sunken Sixties, ends in a boss: Maw, a giant tentacle with a shark's jaws, looming over the same neon metropolis. 200 HP, one gentle attack every 24 seconds (a nudge, or one dim ink block). The easy fall speed is unchanged. The city, its creatures, Reduce Motion, test links and saved progress stay.
- Maw growls instead of talking: a deep sine growl with a mid harmonic, lowpassed, on the intro, on hits, on each attack and on defeat. No noise.
- `game.js` is cache-busted to `v=42`.

## v41 additions
- Sunny's defeat wave is about 8 dB louder than in v40, with extra mid sines (about 160–700 Hz, cut off at 1.6 kHz) so a phone speaker can carry it. A soft clip keeps the stack under 0.8. His spoken line still plays on top. No noise.
- `game.js` is cache-busted to `v=41`.

## v40 additions
- One notch easier, about 7% slower fall. Level 1 is 1.07 s per row instead of 1.00 s. The ramp (6% then 8% per level, and 6% from stage 8) is unchanged. The floor is 0.17 s through stage 7, 0.15 s from stage 8, 0.14 s on stages 10–12, and 0.15 s for the vampire. Boss health and attack timers are unchanged.
- When Sunny goes down, the sad-trombone sting is a wave rolling in and washing out, synthesized from low sines with no noise. His spoken “Wipeout! Glub… glub…” still plays on top.
- `game.js` is cache-busted to `v=40`.

## v39 additions
- Sunken Sixties is an underwater metropolis: a far skyline, a mid city of googie towers, domes and bubble habitats, glass tubes, a bubble-dome food court, construction with welding divers, and traffic (mini-subs, bubble-cars, a cargo sub, a tube pod, drones, a manta hover). A whale crosses the distance, an eel peeks from a tower, and starfish sit on the floor. The street of made-up neon names stays. The middle of the board stays clear. Reduce Motion holds the city still.
- Sunny, Gazza and Count Blockula speak with pre-rendered neural voices instead of the formant synth. Sunny is Kokoro `am_puck` (Apache-2.0), slowed into a California drawl. Gazza is Kokoro `am_fenrir` (Apache-2.0), the closest natural male in that set: Kokoro has no Australian voice, and the published Piper set has no Australian model with a license cleared for commercial use. The vampire is Kokoro `bm_fable` (Apache-2.0), pitched down a little with a short hall echo. Every existing line and trigger is kept. Clips are Opus at 80 kbps with an MP3 fallback at 128 kbps.
- `game.js` is cache-busted to `v=39`.

## v38 additions
- Sunken Sixties is a neon skyline. Restaurants and the motel are multi-story googie towers on both sides, with stacked floors, lit windows, rooftop signs, antennas, and tops that fade into the light. The playfield stays clear.
- Solaris Keep has a new laid-back electro-funk bed at 110 BPM: slap bass, wah clav chords, a soft vocoder line, a light kick, warm pads, and a dorian harpsichord pluck. It sits under Solaris's voice. No noise bed.
- `game.js` is cache-busted to `v=38`.

## v37 additions
- Solaris's lines are recorded again. The previous clips were cut off and hissy because the quantized speech model wrote broken samples (not-a-number and huge spikes) into the middle of several lines, and the encoder turned those into silence plus noise. These are full takes from a stable render, denoised, with a short fade and a quiet tail. Nothing stops a line once it has started.
- Tomorrow Park's music is high-energy electro at 128 BPM: a punchy sidechained kick, off-beat bass, supersaw hooks, vocal-style chops, and a build that drops back into the loop. No noise bed.
- Sunken Sixties has a street of made-up neon places under the board (Burger Bay, Reef Sushi, Coral Cafe, Tidal Inn, Orbit Diner) plus Lagoon Lunch and Moon Malt above it, with flickering signs, lit windows, a motel tower, and a fish slipping into the cafe.
- `game.js` is cache-busted to `v=37`.

## v36 additions
- Stages 10, 11 and 12 now play original vaporwave-infused techno (four-on-the-floor, crisp tonal hats, a rolling bass and chorused maj7/min9 pads). Tomorrow Park is the brighter one, Sunken Sixties sits deeper and more filtered, and Solaris Keep adds a dorian line with a choir-like synth and a plucked harpsichord figure. The menu bed and the other stages are unchanged. There is no noise bed.
- Tomorrow Park has bird flocks, a couple of robot birds, a swinging ship and a busier crowd. Sunken Sixties adds an octopus, more kinds of fish, seahorses, crabs, a pufferfish, and a construction yard worked by divers in brass helmets. Solaris Keep shows sparring, a pell, archery and a distant joust, plus more birds over the hills. Reduce Motion holds those moving parts still.
- Solaris speaks with pre-rendered audio instead of the old formant synth. The voice is Kokoro-82M `bm_george` (Apache-2.0, https://huggingface.co/hexgrad/Kokoro-82M), a calm British male, with a short courtyard echo. Sunny and Gazza still use their synthesized voices. The clips are `voice/sol/a1`–`a18` as Opus, with MP3 fallbacks.
- `game.js` is cache-busted to `v=36`.

## v35 additions
- Stages 10–13 are much busier: a ferris wheel, spinning rocket, saucers, coaster and crowds at Tomorrow Park; fish, turtles, kelp, a submarine and a manta ray under the sea; villages, flags, guards and a passing dragon at Solaris Keep; a fuller graveyard, stained glass, coffins, fog and candles in the tomb. Reduce Motion holds those moving parts still. The park sign no longer leaves a clipped word under the board.
- New slowed vaporwave loops (chorus chords, tonal lo-fi drums, no noise bed) for Tomorrow Park, Sunken Sixties, Solaris Keep, and the store / stage-select menus. The title theme is unchanged.
- `game.js` is cache-busted to `v=35`.

## v33 additions
- **Three stages, thirteen in all.** Tomorrow Park (stage 10), Sunken Sixties (stage 11) and Solaris Keep (stage 12) sit between the haunted forest and the vampire. Count Blockula, his tomb, his music and his fight move to stage 13, and the victory screen waits until he falls. Sunny is still the stage 3 boss and Gazza is still the stage 6 boss.
- Each new stage has its own frame (atomic orbit, bubble dome, battlement), backdrop, palette, particles and vaporwave loop. Solaris speaks about eighteen original lines through the same formant voice as the bosses, tuned warmer and more British, plus a speech bubble. Stage select on the title remembers how far you have reached (`bb_reach`). An older save with no reach stored keeps stages 1-9 open if the vampire was already beaten, and leaves the wallet, scores and stats alone.
- `game.js` is cache-busted to `v=33`.

## v32 additions
- **Playfield wobble**: the rectangular grid, round cells, blocks and the themed frame gently sway together — a slow sine, a tiny rotation, and a soft wave along the rows and columns, only a few pixels over about 4 seconds. Cosmetic only: collision, input and the 4-in-a-line rule stay on the straight grid. Reduce Motion (Options, or the system setting) turns the wobble off.

## Wallet + STORE
Every game's cash is **banked** into a wallet when the game ends ("Banked +$X"), saved on the device. The wallet shows on the
title screen and in the **STORE** (title menu). Everything is bought with in-game cash only; there are no real-money purchases.

- **Power-ups** (kept in inventory): **Row Wipe** $1,000 (a laser sweeps the bottom row away) and **Bomb Block** $2,000
  (your next piece is a bomb that blasts a 3x3 area). In a game, tap the ⚡ button in the HUD: the game pauses and a quick
  menu shows how many you own and lets you USE one or BUY more with wallet cash.
- **Backgrounds** (cosmetic, overrides the stage scenery): any stage theme ($5,000–$35,000; Tropical Tides is free, Tomorrow Park $26,000, Sunken Sixties $29,000, Solaris Keep $32,000, Vampire's Tomb $35,000)
  plus store exclusives **Candy Land** $20,000, **Retro Arcade** $25,000, **Sunset Desert** $30,000. Pick STAGE THEMES to go back to automatic.
- **Block skins**: Classic Glossy (free), Neon Outline $8,000, Pixel Retro $10,000, Jelly $15,000, Gemstone $40,000.
  Every skin keeps the colors and symbols readable.

## Editions
- **FREE** (the default): the wallet starts at $0. Planned to carry minimal ads; none are implemented yet (`maybeShowAd()` is the hook and only counts requests).
- **FULL** (purchased): no ads at all, plus a one-time **$1,000** starting bonus. Switching FREE → FULL grants it once (never again, even after switching back).
- The title shows a FREE / FULL badge. **UPGRADE TO FULL** in the store is a placeholder ("coming soon").
- **Developer toggle:** tap the BLOCK BONANZA logo **5 times** quickly to switch editions, or open the game with
  `?edition=full` / `?edition=free` (e.g. https://alis0712.github.io/block-bonanza/?edition=full).
- Code hooks for real IAP and ads later: `isFullEdition()`, `grantFullEditionBonus()`, `setEdition()`, `IAP.purchaseFullEdition()`, `maybeShowAd()`.

## Music
A vaporwave / future-funk soundtrack (original material, synthesized offline: no samples): a chopped disco-funk loop,
swung 16ths, slap funk bass with ghost notes, congas and tambourine, sidechain pump and a few stuttered vocal chops.
Each stage has its own seamless loop (`music/loop-NN.b64`, base64 MP3, ~0.8 MB) loaded when the stage starts, with the
next stage preloaded. A matching danger layer fades in when the stack gets high, and a comeback / victory fanfare hits on
the beat. Stage changes land on the next bar. If a file can't load, the old live Web Audio synth plays instead.

On stage 1, Tropical Tides, a few surfers paddle out, catch waves, carve and sometimes wipe out in the background,
with a soft wave crash each time someone catches a wave.

All backgrounds are drawn procedurally on canvas: static scenery is pre-rendered once, and only the moving parts animate.

Playtest links (this visit only: they do not write `bb_reach`, the wallet, or scores, and they do not pay the victory bonus): `?stage=N` (1–17) starts that stage immediately, e.g. https://alis0712.github.io/block-bonanza/?stage=17. `?unlock=all` opens every stage in the stage select, e.g. https://alis0712.github.io/block-bonanza/?unlock=all. `?boss=surfer`, `?boss=gator`, `?boss=maw` and `?boss=vampire` jump straight to a boss fight. `?music=rock` plays the rock beds for this visit only, e.g. https://alis0712.github.io/block-bonanza/?music=rock and https://alis0712.github.io/block-bonanza/?music=rock&stage=1. `?music=techno` does the same for the techno beds. `?music=classical` and `?music=pop` fall back to vaporwave.

Also: ghost piece, lock delay, SRS wall kicks, particles and screen shake, animated backgrounds and a procedural techno
track per stage, top-10 best scores with initials, wallet and store items (all saved on the device).

## Sound on iPhone
Tap the start screen once to turn sound on. If it's still silent,
check the ring/silent switch and the volume buttons.

`icons.tar.b64` holds the app icons (base64 tar); a small GitHub Action unpacks them into the PNGs at the root.

## Copyright
© 2026 goneRogue Entertainment. All rights reserved.

BLOCK BONANZA, including its code, music, artwork and name, is proprietary software of goneRogue Entertainment.
This repository is public only so the game can be hosted on GitHub Pages. No license is granted to copy, modify,
redistribute or reuse any part of it. See [LICENSE](LICENSE).

## Audio de-hiss (v24)

A steady 6-16 kHz floor in the pre-rendered music loops read as white noise on every stage, the menu and the boss fights. The music bus now runs through a high shelf (-7 dB at 7 kHz) and a 13 kHz low-pass before the master. Boss voice breath noise is low-passed at 3.2 kHz and 45% quieter, and the pre-drop uplifter sweep tops out at 6.5 kHz instead of 9.5 kHz. Ambience beds were already dark (brown noise below 1.2 kHz) and stop on transitions. The Unity port applies the same filters (MusicDeHiss on the music sources, breath low-pass in the voice synth).

## Testing the full edition (v27)
- `?preview=full` previews the full edition for the current page load only. Nothing is saved and no $1,000 bonus is granted. The edition badge reads PREVIEW.
- `?edition=full|free` and the 5-tap logo toggle work only on dev hosts (localhost, 127.0.0.1, file:). The live site ignores them.
- On touch devices in landscape, a "rotate to portrait" overlay pauses the game.

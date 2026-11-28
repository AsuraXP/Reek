# Continuity — zombie_day1

## 1. Style block (copy VERBATIM into every prompt)

```
flat 2D cartoon illustration, thick uneven black ink outlines of varying weight, muted
mustard-beige paper-textured surfaces, desaturated dusty-blue and sage-grey palette with a
single warm buttery-yellow accent light, flat cel shading with soft matte shadow shapes, no
gradients on characters, subtle paper grain, wide 16:9 composition, deadpan comic tone
```

**Render rules**
- Line: single-weight-ish black ink, slightly wobbling, corners rounded — never vector-crisp.
- Colour: walls mustard-beige (#e8ceb0 range), furniture dusty blue (#7d9bab) and sage (#9aa896),
  cloth warm butter (#e8c86a). One yellow accent per frame maximum (lamp, blanket, mug, vest).
- Shadow: flat grey-brown shapes at very low opacity, no soft airbrush falloff.
- Light: single directional source per frame (window, lamp, TV), everything else matte.
- Never: gradients on skin/characters, photoreal texture, 3D bevels, lens flare, sparkle, glow bloom.
- Texture: faint paper grain + a few dust specks. No halftone dots, no sketched hatching.

## 2. Character blocks (copy VERBATIM)

**you** (protagonist — appears in ~60% of rows)
```
the protagonist (you): bean-head figure, huge round white head, two small dot eyes with heavy
half-closed lids, one thin curved eyebrow, small flat frowning mouth, no nose, thin solid-black
stick limbs, round dot hands with no fingers, short untidy black scribble hair with three tufts
```

**zombie** (infected)
```
an infected person: bean-head figure, huge round white head tilted slightly too far to one side,
blank white dot eyes with no pupils, loose hanging jaw, pale sage-grey skin, thin black stick
limbs held too straight, standing unnaturally still
```

**mrs** — Mrs. Okafor from 3B
```
Mrs. Okafor from 3B: bean-head woman, huge round white head, small dot eyes behind round glasses,
tight grey curls, dusty-blue floral housecoat
```

**mgr** — store manager
```
the store manager: bean-head man, huge round white head, heavy brows, short grey moustache,
green produce vest over a checked shirt
```

**nurse** — infected nurse
```
the infected nurse: bean-head woman, huge round white head tipped down, blank white dot eyes,
pale sage skin, crumpled light-blue scrubs, hospital lanyard swinging
```

**sis** — the sister (phone photo only)
```
the sister (seen only as a small phone photo): bean-head woman, huge round white head, dot eyes,
dark curls, mustard-yellow jumper
```

**crowd** — the group in the parking lot
```
a small group of survivors: three bean-head figures with huge round white heads, dot eyes,
thin black stick limbs, plain dark jackets and one orange beanie
```

## 3. Reference discipline

- `refs/` images are **art-style and character-shape inspiration only**: ink weight, head
  proportions, palette, flat shading, paper grain.
- **Never** use a ref as a spatial or background template. Each row's action/camera clause
  dictates a new room, street, floor or angle — the living room from the reference never repeats.
- Backgrounds must never repeat two rows running, even inside one location.

## 4. Content moderation log

| Avoided | Replacement | Why |
|---|---|---|
| Graphic bites, blood spray, torn flesh | dark floor smears, off-frame impacts, bodies standing still | platform-safe, and stillness reads scarier |
| Military insignia, real unit names | plain barriers, hi-vis vest, clipboard | no insignia |
| Brand names on packaging | blank tins, generic app icons, small player bar | no logos |
| Real named living people | invented neighbours (Mrs. Okafor, the store manager) | studio rule |
| Suicidal ideation wording | "you think the thing you're not supposed to think" then survival | keeps the turn hopeful |

## 5. Locked style refs

| File | What it locks |
|---|---|
| `refs/reference1.png` | user-supplied target: bean-head idle on a couch, ink weight, palette, paper grain |
| `refs/style_livingroom.png` | generated test — flat interior, lamp accent, TV light (approved as style lock) |
| `refs/style_street.png` | generated test — outdoor street, overcast flat light, same ink/palette |

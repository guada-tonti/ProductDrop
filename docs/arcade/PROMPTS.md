# Prompts de arte — herramienta integrada de generación de imágenes

Modo utilizado: **built-in image_gen**, con transparencia real para planchas/objetos y referencias locales. No se utilizó CLI ni API key. Los archivos originales generados permanecen en `.codex/generated_images/01a2388e-1d10-7443-bc8b-65c293ec7a1d`; sus derivados finales portables están en `public/games/kampus-arcade-v1`.

Especificación compartida de personajes: production 2D sprite sheet, detailed crisp 16-bit pixel art, dark defined outlines, expressive big head, short legs, oversized exact product sneakers, match supplied Orbit chibi proportions. Transparent background; 8 full-body poses in strict 4 columns × 2 rows, equal cells, same body scale and foot baseline, generous padding, no labels, text, scenery or ground shadows. La plancha de Orbit de 16 poses es la suministrada; no se regeneró su diseño.

## Cruiser 50

Referencias: personajeOrbit60.png (proporciones/estilo), 1-cruiser.png (personaje/época), 1-cruiser50.png (zapatilla). Prompt específico: female chibi, dark brown retro ponytail, red white polka-dot bow, mint short sleeved diner uniform, cream apron red piping. Sneakers mint/cream with red side sweep, green star, checkerboard midsole and red outsole. Row1 idle smile arms down; mixing spoon in silver milkshake cup; handing finished pink milkshake; happy success arms up. Row2 disappointed shrug; selecting ingredient pointing right; stirring vigorous; celebrating wink. Each pose fully inside its cell, crisp pixel shading.

Fuente final: `exec-1bcd4ad9-a8bc-4afa-9135-29f06f650577.png`.

## Groove 70

Referencias: Orbit, 3-70.png, 3-groove70.png. Prompt específico: adult-inspired chibi woman, warm brown skin, voluminous dark curly hair, yellow floral headband, orange floral bell sleeves, mustard vest, teal bell-bottom jeans, gold hoops. Oversized cream sneakers with orange/brown overlays, brown/orange/mustard/teal waves, teal heel, golden star and brown outsole. Row1 idle hand hip; disco point LEFT; both arms UP; disco point RIGHT. Row2 hands down bent knees; spin 3/4 back; slide lean; ecstatic arms-up celebration. Expressive coherent dance poses, same head/body scale.

Fuente final: `exec-77d0cba1-c531-4149-a1f6-3fb1943d37e9.png`.

## Volt 80

Referencias: Orbit, 4-volt80.png (board), 4-volt80.png (foto zapatilla). Prompt específico: brown skin, high brown ponytail/pink scrunchie, teal-white-pink headband, lime earrings, blue/violet/lime cropped jacket, white lightning tee, pink shorts, striped wristbands. Exact royalblue/white/hotpink sneaker, purple lightning outlined lime, purple heel air bubble; add only quad-skate chassis and pink wheels. Row1 skating idle right; stride A; stride B; jump knees bent. Row2 graceful360 arms extended; backwards looking left; one-foot glide; wobble/flailing. No generic skate boots.

Fuente final: `exec-1f63af43-bc4d-4190-b59c-8da96e248b3c.png`.

## Rebel 90

Referencias: Orbit, 5-rebel90.png (board y zapatilla). Prompt específico: brown-skinned chibi boy, dark curls, backwards teal cap red strap, silver chain/hoop, oversized black jersey90 red-white borders, teal baggy shorts. Cream/white/gray mesh sneakers, red/black angular graphics, teal lace overlays, white star, chunky white air midsole, black/red outsole. Row1 idle; ball at chest preparing; crouch charging; release arms up tiptoes. Row2 wrist-flick followthrough; fistpump; disappointed headtilt; celebratory jump. Textured orange basketball, no generic basketball boots.

Fuente final: `exec-3e9873ed-2482-436a-8cfc-ce12d276a95d.png`.

## Cyber 00

Referencias: Orbit, 6-cyber00.png (board y zapatilla). Prompt específico: warm tan male chibi, asymmetrical spiky dark hair, silver/pink goggles forehead, silver bomber cyan/pink details, black star tee, baggy blue-gray cargo pants, metal chain/hoop. White mesh sneakers with silver sweeping metallic panels, icy-cyan aerodynamic fin/air bubble, thin pink trim, black outsole. Row1 ready idle; left step; right step; holding glowing yellow folder. Row2 crouching catch; recoiling from magenta virus; thumbs up sparkles; joyful fist-raised celebration.

Fuente final: `exec-3884aefd-d02f-49d4-bdab-02441dd20213.png`.

## Orbit — fondo limpio

Referencia: 2-orbit.png. Prompt: only a clean wide16:9 background, detailed16bit night navy/celeste/cream pixel art. Large blue-green Earth upper left, layered distant cobalt/lavender jagged lunar mountains, tiny orange/cream observatory far right horizon. Bottom third dark shaded mountains. Absolutely no playable foreground ground, floating platforms, coins, collectible terrain stars, flags, characters, arrows, UI, words or logos. Sky stars are fine. Atmospheric depth and crisp hand-pixel shading.

Fuente: `exec-17a44b77-2b1a-4884-98f5-cb322a1506f1.png` → `orbit/background-clean-v2.webp`.

## Orbit — atlas de terreno

Referencia: 2-orbit.png. Prompt: production transparent lunar terrain sprite atlas, detailed16bit cream dusty tops and blue/lavender faceted/cratered stone. Exactly4 separated assets in2×2 equal cells with generous padding: top-left solid square side-view lunar block, flat horizontal walkable cream surface; top-right long low4:1 floating rocky platform with tapering underside; bottom-left cream/orange four-leg lunar module blue window closed door no text; bottom-right highlighted blue-purple lunar boulder pile. No characters, coins, UI or sky.

Fuente: `exec-a91feb69-b6f9-4781-8fbd-1a67d7b8db6f.png` → `orbit/terrain-{0..3}.webp`.

## Atlas común de objetos

Referencias: boards Cruiser, Orbit y Cyber. Prompt: production game object atlas, detailed crisp16bit pixel art, dark outlines, cream highlights, transparent background. Exactly16 objects in strict4×4 equal cells, generous padding, no words/UI/shadows. Row1 classic50s empty fluted stem glass; taller empty fluted stem glass; classic glass plain vanilla milkshake no topping/straw; tall version. Row2 retro red-cap glass milkbottle; strawberry/leaves; segmented dark chocolatebar; whipped cream dollop. Row3 glossy red cherry/green stem; textured orange basketball; gold five-point collectible star; yellow file folder. Row4 iridescentCD; menacing magenta digital virus; orange/cream traffic cone; gold sparkles. Recognizable shaded sprite objects, no flat generic icons.

Fuente: `exec-a0a2b2a2-0723-43c2-bb08-0fa558bcd40d.png` → `shared/props.webp`.

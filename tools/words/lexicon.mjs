// What everyday words suggest about letters. Design judgments, written by hand (built with AI help; plain data at run time).
// w stroke weight, W letter width, c thick-thin contrast, s letter spacing, f serifs, r rounded ends, m fixed width, i slant, q squarish.
// Digits are tenths. A phrase uses _ for spaces.
export const LEX = `
r8 w3 c-3 f-6: friendly cute kid child children toddler baby playful fun cuddly huggable adorable silly goofy cheerful happy joyful giggly whimsical kiddie babyish childish childlike youthful bouncy
r8 w2 c-3 f-5: kindergarten preschool daycare nursery classroom playground toy teddy crayon puppy kitten bunny duckling dinosaur birthday storytime toddlers sleepover lullaby pajamas
r9 w8 W6 c-3 f-5: bubble bubble_letters balloon_letters bubble_writing
r9 w6 c-3 f-5: balloon marshmallow cloud pillow puffy fluffy cotton_candy donut doughnut gummy squishy jelly dough inflatable plump chubby pudgy blob cushion bubblegum hippo panda
r7 w4 f-4: candy lollipop cereal cupcake frosting icing cookie sprinkles popsicle ice_cream dessert sweet sweets milkshake jellybean pudding pancake waffle cartoon
r7 w2 c-2: bakery pastry muffin honey jam homemade cozy warm welcoming inviting snug hug comfort comforting homey soft gentle tender kind caring loving family neighborly approachable pet dog cat grandma mom motherly blanket sweater mitten cocoa pajama picnic
r5: handmade hand_made
r5 f3: cottage country_kitchen farmhouse rustic_kitchen quilt knitting craft crafty
r6 w3: smoothie juice yogurt lemonade surf beach surfboard laid_back chill sunshine tropical splash pool summer vacation hippo
r7 w6 f-3: groovy disco 1970s 70s seventies hippie funky retro_diner bowling psychedelic lava_lamp roller_skate 60s sixties
r5 w3 c2: neon neon_sign diner jukebox soda_fountain
w8 r-6 f-3: tough brutal aggressive angry jagged metal menacing fierce savage warrior monster beast rage violent gun gun_range tactical ammo weapon combat battle fight fighter boxing wrestling mma gladiator tank armor army military war soldier marine_corps commando grenade bulldozer hammer sledgehammer anvil
w7 r-5 f-4: strong powerful sturdy solid rugged robust industrial steel iron concrete brick girder beam construction contractor builder truck tractor machinery factory forge warehouse crate shipping_crate cargo mining excavator crane diesel engine mechanic garage hardware_store toolbox roofing plumbing_truck welding lumber demolition fortress bunker boulder rock granite mountain bear bull gorilla rhino elephant mammoth ox
w8 r-3 f-3: loud thunderstorm storm shout shouting scream screaming blaring attention grab_attention pop stand_out punchy bold_statement in_your_face impactful blockbuster explosive thunder explosion roar powerlifting strongman gym bodybuilding wrestler
w7 W3 f-4: sport sports sporty athletic team jersey baseball football basketball hockey rugby soccer league championship tournament stadium scoreboard race racing motorsport monster_truck speedway
i6: fast speed speedy quick racing race motion swift rush sprint turbo jet
w6 r-2 f-4: poster billboard banner headline sign signage storefront flyer placard protest rally thumbnail album rap hip_hop hiphop graffiti street_art skateboard skate punk rock_band band concert gig festival mixtape sticker hoodie streetwear sneaker
w4 f-3: t-shirt tshirt shirt cap label packaging sticker
w6 r-4 f-4 W-4: movie_poster action_movie film_poster superhero comic_book thriller
w-5 r-5 c3: horror scary spooky creepy haunted ghost vampire witch halloween zombie eerie sinister nightmare gothic_horror
w-6 c7 f4: elegant classy fancy luxury luxurious chic glamorous sophisticated refined posh upscale expensive high_end premium opulent couture fashion runway vogue perfume cologne fragrance jewelry jeweler diamond gold pearl champagne silk satin velvet lace boutique cosmetics lipstick beauty bridal wedding bride gala ballroom ballet ballerina opera swan costs_a_lot_of_money lot_of_money rich wealthy exclusive five_star graceful delicate
w-3 c5 f3: romantic romance love rose valentine poem anniversary invitation invite engagement
i6 w-3 c4 m-9: handwriting handwritten hand_written cursive script signature calligraphy penmanship love_letter flowing swirly ink quill autograph fountain_pen brush brushstroke diary
i5 m-9 f-4: casual scribble doodle marker chalk note scrawl hand_drawn
w-7 r1 f-3: airy breeze breezy feather whisper weightless wispy ethereal gossamer mist fog spider_web cobweb frost snowflake thread needle toothpick twig hair eyelash thin_lines dainty fragile faint subtle dragonfly butterfly petal skinny_dip straw stick wire
w-5 s4 r2 f-3: calm serene peaceful zen yoga spa meditation meditative relaxing tranquil quiet soothing mindfulness wellness massage sleep sleepy dream dreamy bedtime moon breath breathing minimal_spa lotus
w-2 f-3 c-3 r-1: simple plain basic
w-3 f-6 c-3 r-2: minimal minimalist clean uncluttered bare scandinavian nordic stripped_down understated
f-8 r-2 c-3: modern contemporary sleek startup tech technology software app website digital online user_interface ui dashboard saas platform cyber data cloud_computing ai gadget smartphone phone tablet e_commerce fresh up_to_date current innovative cutting_edge
f-6 W3 q8 r-3: futuristic future sci_fi science_fiction space spaceship robot robotic alien galaxy astronaut rocket nasa laser cyberpunk hologram android planet starship techno mecha 
f-5 r-6 w-1: professional corporate business serious businesslike grown_up adult mature formal consulting finance accounting accountant bank banking insurance office enterprise engineering architect architecture precise technical scientific science laboratory
f-6 r-3 c-4 s3: clinic doctor dentist hospital medical health healthcare pharmacy nurse patient medicine prescription wristband
f8 w1 r-5 c3: law lawyer attorney legal court courthouse judge university college academic academy diploma certificate degree scholarly professor parliament government senate constitution monument memorial gravestone tombstone headstone epitaph carved engraved chiseled inscription old_building courthouse_steps pillar column marble stone institution museum library archive trustworthy
f8 c3 r-3: book novel chapter literary literature author poetry poem_collection story_book memoir biography magazine newspaper journal editorial essay print bookish storybook bible scripture hymn prayer church cathedral monastery resume cv text_book textbook encyclopedia dictionary classic classical timeless traditional old_school old_fashioned vintage antique heritage historic historical victorian edwardian nostalgic nostalgia old_timey old_time dignified respectful distinguished stately noble royal aristocratic
f7 w2 r-1: leather tobacco whiskey bourbon cigar pipe saloon steakhouse steak chophouse barbershop barber tavern pub inn winery wine vineyard brewery beer distillery cellar coffee_roaster roastery deli butcher cheese general_store western cowboy wild_west ranch rodeo saddle pirate treasure_map medieval knight castle renaissance wizard fantasy dragon tale fairy_tale folklore apothecary tea tea_house autumn cabin lodge detective mystery noir 1930s 1920s_novel 1890 19th_century black_and_white_movie silent_film old_movie
w4 f5: western wanted_poster cowboy rodeo saloon brewery beer whiskey bourbon steakhouse pirate barbershop stamp stamped
f7 c5 w-2 r-3: dark_academia academia light_academia
f-7 q5 W3 r3 w2: y2k 2000s frutiger_aero
w9 r-7 f-6 q4: brutalist brutalism
r6 f4 w-2: cottagecore
f6 w4 c3: steampunk clockwork
f-6 W4 w3: vaporwave synthwave
f-7 c-4 r-3: swiss helvetica_like bauhaus international_style
w7 W4 r-4 f-6: star_wars
f7 c5: harry_potter hogwarts lord_of_the_rings game_of_thrones witchcraft
f6 w6 c5 r-6: blackletter gothic_letters
w8 r-6 f-3: heavymetal
w7 r-4 f-4: heavyduty
W-5 c4 f-3: art_deco deco gatsby 1920s twenties roaring_twenties
i4 c4: 1890 vintage_postcard old_letter
c6 w-1: chocolate chocolatier truffle cocktail lounge martini velvet_rope casino midnight noir jazz theater theatre broadway drama dramatic cinematic
m9: typewriter computer_screen old_computer terminal console code coding programming programmer developer hacker command_line receipt receipts_printer cash_register ticket_printer source_code matrix ascii teletype punch_card emulator spreadsheet_columns columns_line_up line_up_columns screenplay
q7 r-5 m4: pixel 8_bit arcade video_game retro_game gameboy
f-7 c-4 s3 r-1: street_sign road_sign road highway traffic wayfinding airport departure_board train_station subway bus map hiking hiker navigation gps screen display_board easy_to_read readability accessible accessibility clear subtitle caption instructions manual form invoice table spreadsheet numbers chart scoreboard label_maker
w3 s3 f-5 c-4: far_away across_the_room across_the_gym from_a_distance back_row distance tiny_screen small_screen sunlight glance small_print large_print bad_eyesight low_vision elderly senior old_people subtitles projector
s6 W3 c-3 f-3 m-1: dyslexia dyslexic trouble_reading crowded_page hard_to_read struggles_to_read grandma_could_read grandmother_could_read
w4 s4 c-3: hard_to_read hard_to_see difficult_to_read tough_to_read tricky_to_read can't_read can't_see can't_make_out cannot_read unreadable illegible readable legible eye_strain strain_my_eyes hurts_my_eyes
r-6 w1: sharp_knife knife blade razor sword edge edgy crisp crystal ice icy shard spike thorn dagger lightning needle_point glass
f-3 q5 w5: stencil military_crate army_crate stamped_crate crate
i5 r3: signature_look elegant_script italic_feel
w-2: easy_on_the_eyes light_hearted
w6 c-2: thick_skinned chunky_knit
w5: serious_weight stern commanding authoritative confident bold_brand dominant hefty bulky massive giant huge enormous mighty
f3 c2 w-2: tasteful polished
f4 r-2: scholar owl fireplace rainy_day candlelight attic
f5 c4: ornate baroque decorative embellished elaborate
r-4 f4: stuffy
r6: girly feminine_soft
c5 w-4: girly feminine
w4 r-3: manly masculine macho
r6 w4 f-3: baby_shower kids_menu petting_zoo zoo_kids fairground carnival circus
f4 w5: circus carnival
r-6: cold sterile clinical harsh stark
w5 s3 f-6 c-4: presentation slides slide_show projector big_hall auditorium keynote
W-4 w4 f-6 c-4: smartwatch smart_watch watch_face small_phone tiny_labels
W-3 m3 f-6 c-4: dashboard lots_of_numbers data_table stock_ticker
f-7 r-3: crypto blockchain cybersecurity fintech gaming
f6 c3: restaurant bistro trattoria osteria italian_restaurant supper_club brasserie menu_for_a_restaurant economist seafood lobster oyster anchor nautical lighthouse sailor maritime capital partners estate manor hotel watch_brand
f7 w-5 c3 r-3: funeral funeral_home sympathy condolence hospice
f6 w-4 c3: poetry poem poet sonnet haiku
r6 w-4 c-3 f-3: sleepy drowsy nap bedtime
r4 w-5: dreamy
r6 f-4: pals buddies learning learn sunflower daisy senior_care nursing_home care_home daycare_center
c5 i4 w3: coca_cola soda_pop
c-4 w-2: sunday_morning lazy_sunday
c-3: wool cozy blanket
w3: toddler
w6: farmers_market chalkboard market_stall market
r-6 f-4 w3: skate_shop
c2 f2: calm_serif
`;
// a trouble to fix, not a look to copy or avoid
export const REMEDY = 'hard_to_read hard_to_see difficult_to_read tough_to_read tricky_to_read can\'t_read can\'t_see can\'t_make_out cannot_read unreadable illegible eye_strain strain_my_eyes hurts_my_eyes far_away across_the_room across_the_gym from_a_distance distance back_row small_print bad_eyesight low_vision trouble_reading struggles_to_read crowded_page'.split(' ').map(w => w.replace(/_/g, ' '));
// where the letters go; it says little about style when the request also names a business, a mood or a thing
export const CARRIER = 'sign signage logo label poster menu card app website web site truck van billboard banner flyer sticker packaging package box shirt t-shirt tshirt book cover board screen magazine invitation invite brand shop store company business title headline signs form note'.split(' ');
// words that say how it should feel; they decide roundness, while things and places decide serifs
export const MOOD = 'friendly friendlier playful warm cozy cute fun gentle soft happy cheerful sweet welcoming inviting approachable silly goofy bouncy elegant fancy classy serious professional corporate modern tough brutal rugged refined calm quiet sleepy dreamy cold sterile harsh childish kind caring loving'.split(' ');

// What words, places, occasions and moods suggest about a font's STYLE. Design judgments written by hand (with AI help); plain data at run time.
// Tenths, minus = works against it. Three-letter codes are Google Fonts' own style names (see TAGS).
export const TAGS = { Rug: 'Expressive/Rugged', Vin: 'Expressive/Vintage', Lou: 'Expressive/Loud', Sin: 'Expressive/Sincere', Pla: 'Expressive/Playful', Sti: 'Expressive/Stiff', Bus: 'Expressive/Business', Awk: 'Expressive/Awkward', Hap: 'Expressive/Happy', Exc: 'Expressive/Excited', Cal: 'Expressive/Calm', Com: 'Expressive/Competent', Act: 'Expressive/Active', Cut: 'Expressive/Cute', Chi: 'Expressive/Childlike', Fut: 'Expressive/Futuristic', Art: 'Expressive/Artistic', Inn: 'Expressive/Innovative', Fan: 'Expressive/Fancy', Sop: 'Expressive/Sophisticated', Han: 'Script/Handwritten', Inf: 'Script/Informal', Upr: 'Script/Upright Script', For: 'Script/Formal', Hum: 'Sans/Humanist', Geo: 'Sans/Geometric', Gro: 'Sans/Grotesque', Neo: 'Sans/Neo Grotesque', Rou: 'Sans/Rounded', Sup: 'Sans/Superellipse', Gly: 'Sans/Glyphic', Tra: 'Serif/Transitional', Old: 'Serif/Old Style Garalde', Ven: 'Serif/Humanist Venetian', Mod: 'Serif/Modern', Did: 'Serif/Didone', Sco: 'Serif/Scotch', Fat: 'Serif/Fat Face', Wac: 'Theme/Wacky', Tec: 'Theme/Techno', Bru: 'Theme/Brush', Dis: 'Theme/Distressed', Pix: 'Theme/Pixel', Woo: 'Theme/Woodtype', Blo: 'Theme/Blobby', Bla: 'Theme/Blackletter', Inl: 'Theme/Inline', Med: 'Theme/Medieval', Ste: 'Theme/Stencil', Dec: 'Theme/Art Deco', Nou: 'Theme/Art Nouveau', Tus: 'Theme/Tuscan', Sha: 'Theme/Shaded' };
// Moods and plain descriptions: these say how the letters should feel, and outrank the topic when they pull against it.
export const MOOD = `
Sop9 Fan8 Cal5 For3 Did5 Rug-7 Wac-7 Chi-7 Lou-4: elegant classy graceful refined sophisticated polished tasteful posh dignified stately gracious genteel poised exquisite
Sop9 Fan7 Did7 Com4 Rug-6 Chi-7 Cut-4: luxury luxurious premium upscale expensive high_end opulent lavish prestigious exclusive couture chic glamorous glitzy ritzy swanky stylish fashionable
Fan9 Art6 For5 Sop4 Vin4: fancy ornate decorative ornamental frilly flourish flourishes swirly curly embellished decorated intricate elaborate baroque rococo
Fan6 Sin8 For6 Sop5 Cal4 Han3 Rug-7 Sti-6: romantic loving tender passionate sentimental heartfelt lovely sweetheart affectionate
Hap9 Pla7 Exc5 Sin3 Cal-3 Sti-7: happy cheerful joyful joyous merry jolly upbeat sunny bright cheery smiling jovial gleeful optimistic delightful
Pla9 Hap6 Wac4 Exc4 Sti-8 Bus-6: playful fun funny silly goofy whimsical lighthearted humorous comical amusing jokey bouncy mischievous cheeky zany
Wac9 Pla7 Awk6 Sti-6 Bus-8: wacky crazy weird quirky odd strange bizarre kooky offbeat oddball eccentric trippy surreal nutty bonkers
Cut10 Chi6 Pla6 Hap6 Rou6 Rug-7 Sti-8 Lou-2: cute adorable cuddly sweet kawaii precious darling teeny huggable fluffy
Chi10 Pla7 Hap6 Han3 Cut6 Sop-8 Bus-9: childish childlike kiddie babyish kidlike
Sin8 Hap5 Hum5 Rou4 Cal4 Sti-7 Rug-3: friendly warm welcoming inviting approachable neighborly kind gentle caring cozy homey comforting snug wholesome personable
Sin9 Hum5 Cal6 Com3: sincere honest genuine humble down_to_earth trustworthy authentic earnest respectful heartwarming
Cal10 Sin5 Hum4 Lou-9 Exc-8 Act-6 Rug-6 Wac-7: calm peaceful serene quiet relaxing tranquil soothing gentle zen restful soft subtle hushed meditative delicate understated mellow
Exc9 Act8 Lou6 Pla4 Cal-9: exciting excited energetic lively vibrant dynamic electrifying thrilling action_packed high_energy pumped wild electric
Act9 Exc6 Fut3 Com3 Cal-6: fast active speedy sporty athletic quick agile swift racing
Lou10 Exc5 Rug4 Cal-9: loud bold shouting attention_grabbing screaming noisy in_your_face punchy striking impactful bombastic booming
Rug10 Lou6 Sti3 Cal-6 Cut-9 Sop-5 Fan-5: rugged tough gritty rough strong powerful sturdy brutal hard aggressive burly macho muscular masculine heavy_duty fierce hardcore
Rug7 Dis9 Awk4 Vin5: worn weathered distressed scratched rusty cracked beat_up battered aged grungy grunge dirty faded chipped eroded torn scuffed
Dis7 Rug8 Awk7 Exc5 Wac3 Cal-7 Hap-8 Cut-9: scary spooky creepy horrifying terrifying eerie sinister menacing nightmarish frightening ghoulish macabre evil bloody gory demonic disturbing
Cal4 Sop4 Old4 Rug2 Awk2 Sin4 Hap-8 Exc-5 Pla-6: haunting melancholy sad somber mournful gloomy wistful moody brooding bittersweet tragic solemn lonely nostalgic_sad funereal
Vin10 Old3 Fut-9 Inn-5: vintage old antique retro classic_look old_time old_timey old_fashioned nostalgic bygone historic heritage throwback traditional period aged_look yesteryear
Com6 Bus5 Sin4 Tra7 Sop4 Cal4 Wac-7: classic timeless conventional established literary scholarly traditional_look
Fut10 Tec7 Inn7 Geo5 Vin-9 Han-7: futuristic space_age sci_fi cyber high_tech robotic digital galactic cosmic otherworldly
Fut6 Tec6 Rug4 Sti5 Vin-5: cyberpunk mecha dystopian matrix hacker
Inn8 Com6 Geo5 Neo5 Bus4 Fut4 Cal3 Vin-7 For-6 Fan-3: modern contemporary sleek cutting_edge innovative fresh forward_thinking progressive current up_to_date disruptive new_age
Cal8 Com7 Neo6 Geo5 Bus4 Fan-8 Vin-5 For-7 Wac-8 Dis-9: minimal minimalist clean simple plain uncluttered bare basic neutral stripped_down pared_back scandinavian nordic no_frills
Bus9 Com9 Sti4 Cal5 Neo5 Pla-8 Wac-9 Chi-9: professional corporate businesslike official serious trustworthy_look executive formal_business no_nonsense authoritative credible
For7 Sop7 Fan5 Sti3 Pla-7 Chi-8: formal black_tie ceremonial regal royal majestic noble imperial aristocratic princely
Com9 Bus6 Hum6 Sti2: readable legible clear practical functional reliable competent efficient accessible sensible straightforward easy_to_read
Han10 Inf8 Sin6 Act3 Sti-8 Bus-6: handwritten handwriting handmade hand_drawn scribbled scrawled personal_note hand_lettered messy sketchy
Inf8 Han6 Hap5 Sin5 Sti-8 Bus-6: casual laid_back informal relaxed_look chill easygoing carefree breezy laidback loose
For10 Fan9 Sop6 Han4 Sin5 Lou-4: calligraphy calligraphic cursive copperplate spencerian
For6 Inf4 Fan7 Sin5 Han5: script flowing joined_up swashy looping
Art9 Inn5 Awk3 Fan3: artistic arty creative expressive avant_garde bohemian boho imaginative abstract experimental painterly unconventional edgy
Sti9 Rug3 Tec3 Com3 Han-9 Cal-1: stiff rigid cold mechanical severe austere robotic_look boxy strict harsh sterile
Awk9 Wac5 Han3: awkward clumsy wonky wobbly crooked uneven off_kilter nervous nerdy dorky
Rou9 Hap4 Cut3 Cal3 Rug-5: rounded round bubbly pillowy curvy smooth blunt_soft
Blo9 Pla7 Cut5 Hap5 Rou6 Sti-8: blobby gooey squishy melting drippy slimy puffy bubble bubble_letters balloon_letters squashy jelly_like chubby plump
Geo10 Com4 Fut3: geometric circular
Gro9 Com4 Vin2: grotesque gothic_sans news_gothic
Neo10 Com7 Bus6: helvetica swiss swiss_style international_style arial grid_based
Hum9 Sin4 Com4: humanist
Sup9 Fut4 Tec4: squarish squircle squared
Gly9 Sop4 Vin3: chiseled carved engraved inscribed inscriptional
Did10 Sop8 Fan5: didone bodoni didot high_contrast fashion_serif
Old9 Sin4 Com5 Vin4: garamond oldstyle old_style bookish
Tra8 Com6 Bus4: times baskerville transitional
Fat10 Lou8 Vin6: fat_face ultra_bold_serif
Bla10 Med8 Vin6 Sti4: blackletter gothic_letters old_english fraktur gothic_script
Med9 Bla6 Vin7 Fan4: medieval knightly gothic_castle middle_ages arthurian
Dec10 Vin7 Sop6 Geo6 Fan4: art_deco deco gatsby roaring_twenties 1920s jazz_age twenties
Nou10 Vin8 Art7 Fan6: art_nouveau nouveau belle_epoque mucha organic_curves
Pix10 Tec7 Vin5: pixel pixelated 8_bit 8bit 16_bit blocky_pixels low_res bitmap
Ste10 Rug7 Sti6: stencil stenciled sprayed_stencil
Woo10 Vin9 Rug6 Lou4 Tus5: woodtype wood_type letterpress wild_west_look slab_poster
Tus9 Woo8 Vin9 Fan4: tuscan spurred
Sha9 Lou6 Vin5 Pla3: shaded drop_shadow three_dimensional 3d shadowed dimensional
Inl10 Vin5 Fan4: inline outlined inner_line double_line lined
Bru10 Han6 Act6 Art6 Inf5: brush brushy painted hand_painted brushstroke paintbrush sign_painted
Vin7 Lou5 Pla6 Hap5 Rou3 Art4 Wac3: groovy funky psychedelic hippie far_out trippy_70s disco seventies 1970s 70s sixties 60s 1960s
Fut5 Tec6 Vin6 Lou5 Act5 Inl3: eighties 80s 1980s synthwave vaporwave neon retro_futuristic outrun
Vin5 Rug4 Awk4 Lou5 Dis4 Wac3: nineties 90s 1990s
Vin9 Hap5 Inf5 Bru3 Fan3: fifties 50s 1950s rockabilly 1940s 40s forties mid_century midcentury
Vin9 Fan7 Tra4 Tus3 Sop4: victorian edwardian 1800s 19th_century steampunk old_world
Cal7 Fan4 Art5 Sin4 Lou-6: dreamy ethereal airy magical enchanting mystical misty floaty light_hearted feathery wispy celestial enchanted
Art5 Fan5 Awk3 Vin5: mysterious arcane occult witchy esoteric cryptic noir gothic
Sin5 Rug5 Vin5 Hum3: rustic earthy natural organic homespun folksy countrified outdoorsy
Exc6 Rug5 Lou7 Dis4 Awk4: rebellious punk anarchic angry defiant badass edgy_look raw
Sop6 Cal4 Fan4 Cut2 Rug-7: feminine girly_look pretty dainty ladylike beautiful gorgeous
Com7 Bus4 Cal4: smart intelligent thoughtful knowledgeable academic
Exc7 Lou6 Act5 Pla5: festive celebratory party_like jubilant triumphant
Lou7 Rug4 Act5 Exc5: heroic epic dramatic cinematic mighty legendary fearless
`;
// Topics: places, trades, occasions, things.
export const TOPIC = `
Fan9 For9 Sop7 Sin8 Cal4 Rug-7 Wac-6: wedding weddings bridal bride groom engagement marriage vows bridesmaid anniversary save_the_date rsvp nuptials honeymoon elopement
Fan8 For6 Sin8 Hap3: valentine valentines love_letter love_song romance_novel poem poetry sonnet love
Fan5 For5 Sop5 Sin5: invitation invitations invite invites
Sop8 Did8 Fan5 Com4 Cal3: fashion vogue runway perfume fragrance cosmetics makeup lipstick beauty jewelry jeweler jewellery diamond boutique champagne lingerie handbag stilettos skincare magazine_cover glamour couture_house silk
Sop7 Fan6 For4 Com3 Vin4: gala ballroom opera ballet orchestra symphony philharmonic theater_royal debutante quinceanera cotillion soiree
Sop6 Vin4 Old5 Art3 Cal4: piano recital violin cello classical_music chamber_music concerto sonata art_gallery museum gallery exhibition curator antiques auction_house
Sop6 Vin5 Old5 Fan4 Cal3: wine winery vineyard bistro brasserie fine_dining restaurant sommelier cognac cheese truffle steakhouse
Rug8 Vin5 Lou4: whiskey bourbon distillery tavern pub brewery beer craft_beer saloon_bar ale brewpub moonshine cigar tobacco
Sin7 Hap6 Inf6 Bru5 Pla4 Vin4: bakery bakeries pastry pastries bread cupcake cupcakes muffin pie pies cookie cookies patisserie donut donuts doughnut baker cake cakes pancake waffles
Sin6 Inf5 Vin4 Bru4 Hap4: cafe coffee coffeehouse coffee_shop espresso tea teahouse deli diner_menu brunch breakfast lunch kitchen cooking recipe recipes cookbook homemade jam honey soup grandma grandmother
Hap6 Pla6 Exc4 Lou4 Vin4 Inf5: pizza pizzeria burger burgers hot_dog taco tacos taqueria food_truck ice_cream gelato fries sandwich noodles snack snacks popcorn
Cut7 Pla8 Hap7 Chi6 Rou5 Blo4: candy lollipop bubblegum gummy sweets sweet_shop cotton_candy sprinkles marshmallow popsicle cereal jelly
Chi9 Pla9 Hap8 Cut6 Rou5 Exc4 Sti-8 Bus-9: kids kid children child toddler toddlers preschool kindergarten daycare playground playroom toy toys nursery_rhyme crayon crayons teddy puppet storytime playdate
Cut9 Cal5 Hap5 Chi5 Rou6 Sin5: baby babies newborn baby_shower nursery infant christening diaper onesie lullaby
Pla8 Exc8 Hap9 Lou5 Chi3: birthday party parties celebration balloons confetti pinata carnival fiesta new_years_eve
Cut6 Pla6 Hap6 Sin4 Rou5: puppy puppies kitten kittens dog dogs cat cats pet pets bunny bunnies hamster petting_zoo veterinarian vet dog_walker dog_walking grooming duckling panda
Pla5 Hap5 Exc4 Rug3 Sin3: zoo safari aquarium animals farm_animals dinosaur dinosaurs elephant monkey jungle
Sin6 Pla5 Chi6 Fan4 Hap4 Art3: storybook picture_book fairy_tale fairytale bedtime bedtime_stories princess unicorn fairy mermaid fable
Fan5 Med7 Vin6 Art5 Bla3: fantasy wizard wizards magic spell spellbook dragon dragons elf elves quest dungeon dungeons sorcerer sorcery potion enchantress rpg tabletop
Med9 Bla8 Vin7 Rug4: knight knights castle castles sword swords viking vikings crusader monastery manuscript renaissance_fair mead scroll bard jousting
Rug8 Dis8 Awk7 Exc5 Lou4 Hap-9 Cut-8: horror halloween zombie zombies ghost ghosts haunted haunted_house monster monsters vampire vampires slasher chainsaw graveyard skeleton skull werewolf witch witches nightmare demon demons poltergeist asylum
Rug5 Lou6 Com3 Exc5 Sti3 Gro5: thriller crime detective mystery murder spy espionage suspense heist noir_film investigation true_crime police
Lou7 Exc6 Rug5 Com3: movie film blockbuster trailer action_movie cinema war_movie
Rug9 Woo9 Tus8 Vin9 Lou4: western saloon cowboy cowboys rodeo wild_west ranch wanted_poster sheriff outlaw bandit frontier stagecoach gunslinger country_western gold_rush
Rug5 Vin7 Sin6 Woo5: country bluegrass folk barn farm farmhouse farmers_market general_store orchard barbecue bbq smokehouse harvest cabin lodge lumberjack
Rug8 Vin5 Woo4 Lou3: camping campground hiking mountain mountains outdoor outdoors wilderness trail national_park fishing hunting forest adventure bear climbing canoe expedition explorer
Rug9 Lou6 Sti5 Com4 Gro4: construction contractor garage mechanic hardware tools factory steel iron welding trucking truck trucks tractor demolition mining plumbing plumber roofing machinery industrial warehouse concrete motor_oil engine
Rug9 Ste8 Sti7 Lou4: army military soldier war tactical combat battle marines bunker crate cargo ammo battlefield regiment
Lou8 Act9 Exc7 Rug6: sport sports football baseball basketball hockey soccer rugby team jersey league tournament stadium championship boxing wrestling mma gym fitness workout crossfit marathon lacrosse varsity
Act9 Exc7 Lou5 Fut4 Rug4: race racing motorsport cars car motorcycle speedway drag_race drift nascar rally turbo skateboard skateboarding surf surfing snowboard bmx skate biker
Lou9 Exc7 Rug7 Dis4 Awk3: rock concert band metal heavy_metal rock_band gig festival mosh_pit guitar album punk_rock drummer
Rug6 Bla7 Dis5 Awk5 Sti5: death_metal black_metal tattoo tattoos biker_gang
Vin6 Sop5 Dec6 Art5: jazz jazz_club speakeasy cocktail cocktails lounge blues swing cabaret martini casino burlesque hotel_lobby grand_hotel
Lou7 Exc7 Fut6 Act6 Tec4: nightclub dj rave edm techno_music dance_party club
Lou8 Rug5 Act6 Wac4 Art6 Bru5: sneaker sneakers graffiti hip_hop rap street_art streetwear mural spray_paint urban breakdance
Pix9 Tec8 Vin6 Pla5 Exc4: arcade arcades video_game video_games retro_game console gamer platformer joystick game_boy space_invaders
Tec8 Fut7 Act6 Exc5 Rug4 Lou4: esports gaming twitch_stream game shooter
Fut10 Tec8 Inn7 Geo5 Com3: space rocket spaceship astronaut planet planetarium galaxy alien aliens ufo robot robots robotics android star_ship satellite moon_landing nasa science_fiction laser
Inn8 Fut6 Com7 Geo6 Neo4 Cal3: technology tech startup app software ai artificial_intelligence gadget electric_car innovation blockchain crypto web saas drone engineering dashboard platform
Com7 Inn7 Fut6 Geo5 Cal4: science laboratory lab physics chemistry biology research_lab biotech genetics math_department observatory
Tec7 Com6 Sti5: code coding programming terminal computer computers developer hacker_news command_line
Com9 Bus9 Cal5 Neo5 Sti4 Pla-8: business company office finance financial accounting accountant consulting consultant insurance invoice spreadsheet resume cv annual_report corporation conference logistics recruiter linkedin tax
Com8 Bus8 Tra7 Sti4 Sop5 Vin2 Pla-9 Wac-9: law lawyer attorney legal court bank banking law_firm investment trust notary legal_firm letterhead certificate diploma government contract embassy
Com8 Bus6 Cal8 Hum6 Sin6: hospital medical doctor clinic dentist dental pharmacy healthcare nurse therapy therapist counseling patient hospice health
Com7 Cal5 Tra6 Sin5: newspaper news journalism editorial article journal textbook academic_paper essay thesis publishing reading book books novel biography memoir history library university college professor encyclopedia
Com6 Hum6 Sin6 Hap3: school teacher classroom education learning tutor lesson worksheet student students community charity nonprofit volunteer church_newsletter
Sin7 Sop4 Vin5 Old4 Cal6 Gly3: church bible religious gospel prayer hymn cathedral temple faith spiritual
Sin7 Cal8 Sop6 Old5 For4 Hap-9 Pla-9 Exc-9: funeral memorial obituary condolence sympathy remembrance in_memoriam gravestone tombstone eulogy
Cal10 Sin5 Hum5 Sop5 Lou-9: yoga spa meditation massage wellness mindfulness retreat incense aromatherapy lotus sleep tea_ceremony monks sauna
Cal6 Sin6 Art4 Fan4 Hum3 Han3: garden gardening flower flowers florist floral botanical plant plants herbal rose roses lavender meadow greenhouse butterfly spring
Inf6 Hap7 Pla5 Act4 Cal3 Bru5: beach summer tropical surf_shop hawaii hawaiian vacation tiki luau island palm ocean pool sunshine lemonade picnic
Vin8 Rug7 Fan5 Dis4 Pla3: pirate pirates treasure treasure_map shipwreck nautical sailor buccaneer
Vin9 Tus7 Woo7 Pla7 Lou7 Exc6 Sha5 Fan5: circus fairground ringmaster carousel sideshow vaudeville funfair clown county_fair amusement_park
Vin8 Hap5 Inf6 Bru4 Pla4: diner jukebox drive_in soda_fountain milkshake rock_and_roll sock_hop pinup hot_rod roller_rink barbershop barber
Hap7 Sin7 Fan6 Vin5 For4: christmas santa holiday xmas carol carols snowman gingerbread sleigh mistletoe hanukkah
Sin6 Vin6 Sop4 Hap4: thanksgiving autumn fall pumpkin_patch
Hap7 Cut5 Pla5: easter easter_egg spring_fair
Art8 Inn6 Exc3: art artist painter design_studio design portfolio photography photographer creative_agency exhibition_poster sculpture craft_fair ceramics pottery studio
Vin7 Han6 Sin6: postcard scrapbook diary journal_entry letter_home letters_home travel_journal typewritten
Com6 Cal4 Sin4 Inn3: travel airline hotel tourism real_estate realtor architect architecture interior_design furniture home
Com6 Hum5 Cal5: sign_for_airport airport wayfinding road_sign signage subway train_station
Lou8 Vin3 Exc5 Rug3 Gro5: poster headline billboard protest rally campaign vote election tabloid sale clearance discount banner
Lou7 Pla8 Hap5 Exc7 Wac5 Act5: comic comics comic_book cartoon cartoons superhero superheroes manga anime sidekick
Vin7 Rug4 Sin4 Han3: old_map explorer_map archaeology pharaoh egypt egyptian
Vin6 Gly7 Sop5 Sti4: roman rome greek greece mythology toga gladiator olympus ancient monument marble
Vin4 Bru7 Art6 Fan3: sushi ramen japanese samurai ninja kung_fu chinese_new_year calligraphy_brush karate dojo
Rug4 Awk7 Dis6 Vin5 Han4: ransom_note serial_killer evidence cryptid conspiracy
Tec5 Dis5 Vin4 Sti6 Com3: typewriter case_file dossier top_secret declassified
Sin6 Cal6 Han5 Fan3: thank_you greeting_card card gift stationery letter note
Sin8 Hap4 Pla2: family reunion mom mother dad father neighborhood neighbor grandpa grandparents home_town
Sop7 Cal5 Com5 Did4: watch watches luxury_car yacht penthouse golf country_club polo estate concierge
Han5 Sin7 Hap5 Inf5 Cut3: knitting sewing quilt quilting crochet embroidery yarn craft crafts crafting handcrafted homemade_soap etsy origami candle candles soap
Cal5 Sin5 Cut4 Fan3 Hum3: bedtime_story lullaby sleepover pajamas blanket moonlight stars starry night_sky
Exc9 Act9 Lou6 Rug5: skydiving bungee paragliding extreme_sports parkour stunt stunts roller_coaster rafting kayaking
Rug6 Awk5 Dis5 Vin3 Exc3: swamp crocodile alligator snake shark wolf wolves crow raven spider scorpion bat bats cave volcano storm thunder lightning
Pla7 Exc6 Hap7 Lou5 Inf4: karaoke bowling laser_tag trampoline mini_golf bingo trivia game_night board_game board_games
Sop6 Com6 Cal5 Tra4: chess bridge_club library_card fencing equestrian horse_riding croquet
Exc7 Fan6 Sop5 Act6 Art5 Rug-3: tango salsa flamenco ballroom_dancing dance dancer dancers dancing latin_dance
Cal6 Sin6 Hum4 Inn3: sunday_morning lazy_sunday sunday slow_morning kombucha juice juice_bar smoothie smoothies vegan salad organic_food health_food granola oatmeal plant_based
Pla5 Rug5 Vin5 Inf5 Lou4: bbq_sauce hot_sauce chili wings sports_bar chicken fried_chicken ribs bacon
Lou6 Pla6 Exc6 Wac5: joke jokes prank meme memes standup stand_up_comedy comedian comedy improv sketch_comedy satire
Fan7 Art6 Exc5 Sop4 Vin5: theater theatre broadway musical drama stage shakespeare drag_show drag_queen costume masquerade mardi_gras
Com7 Rug4 Bus4 Sti4: security locksmith electrician hvac repair repairs maintenance janitor cleaning_service delivery courier shipping warehouse_sale moving_company
Com6 Sti5 Lou4 Rug4: warning danger caution emergency exit no_smoking hazard fire_station firefighter fire_truck ambulance
Cal5 Com5 Sin5 Geo3: baby_monitor calendar planner checklist organizer schedule agenda budget
Sin6 Com5 Vin4 Tra4: genealogy ancestry family_tree military_veterans veterans veteran war_memorial history_museum historical
Vin5 Sin5 Hum3 Rug3 Fan2: tea_towel farmhouse_kitchen country_cottage cottage cottagecore bee bees beekeeper honeybee chickens hen goat sheep horse horses
Exc6 Lou6 Act5 Fut3: energy_drink soda sale_event flash_sale launch_party giveaway
`;

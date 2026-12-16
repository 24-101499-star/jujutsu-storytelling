/* ==========================================================================
   YOU ARE CURSED — data.js
   Every piece of content lives here as plain data. Both pages read it.

   CANON RULE: names, techniques, shikigami, domains, places and events are
   taken from Gege Akutami's Jujutsu Kaisen. No invented stats, powers,
   relationships or quotes. Descriptions are written in our own words.
   Anything that spoils later arcs sits in `classified` and is redacted on the
   character page until the visitor chooses to reveal it.

   - SHOW         series facts for the home page
   - CHARACTERS   the required JavaScript array of character objects
   - SCENE_IMAGES artwork used by the scenes (user-provided official visuals)
   - LOCATIONS    hotspots of the image map (story locations in Japan)
   - CURSED_OBJECTS pool for the random "sealed box" draw
   - SHIKIGAMI / TECHNIQUES / DOMAINS  content for the interactive scenes
   ========================================================================== */
(function () {
  'use strict';

  const SHOW = {
    title: 'Jujutsu Kaisen',
    titleJP: '呪術廻戦',
    creator: 'Gege Akutami',
    publisher: 'Shueisha · Weekly Shōnen Jump',
    studio: 'MAPPA',
    genre: ['Dark Fantasy', 'Supernatural', 'Action', 'Shōnen'],
    releaseYear: 2020,
    seasons: 3,
    seasonList: [
      { label: 'Season 1', arc: 'From Sukuna’s finger to the Kyoto Goodwill Event', years: '2020 – 2021' },
      { label: 'Season 2', arc: 'Hidden Inventory / Premature Death · Shibuya Incident', years: '2023' },
      { label: 'Season 3', arc: 'The Culling Game, Part 1', years: '2026' },
    ],
    upcoming: 'Season 4 · The Culling Game, Part 2 (announced)',
    movie: 'Jujutsu Kaisen 0 (2021)',
    description:
      'Fear, regret and shame: every human leaks negative emotion, and it collects as cursed energy. Cursed energy takes shape as curses, creatures that hide in plain sight and that almost no one can see. ' +
      'Jujutsu sorcerers can. When high-schooler Yuji Itadori swallows a rotting finger to protect his friends, he becomes the vessel of Ryomen Sukuna, the King of Curses. ' +
      'Instead of being executed on the spot, he is sent to Tokyo Jujutsu High, where curses are fought with curses.',
  };

  /* --------------------------------------------------------------------------
     CHARACTERS — the required array of character objects.
     id       key saved to localStorage, read by character.html
     image    portrait (drop official artwork you choose into the slot)
     theme    colours + the background effect used on character.html
     ------------------------------------------------------------------------ */
  const CHARACTERS = [
    {
      id: 'yuji', name: 'Yuji Itadori', nameJP: '虎杖 悠仁', glyph: '虎',
      epithet: 'Sukuna’s Vessel', group: 'Tokyo Jujutsu High · First-years',
      image: 'assets/images/characters/yuji',
      theme: { key: 'impact', primary: '#ff3b30', secondary: '#ffb347', ink: '#140605' },
      grade: 'First-year student', affiliation: 'Tokyo Jujutsu High', birthday: 'March 20',
      voice: { jp: 'Junya Enoki', en: 'Adam McArthur' },
      technique: 'No inherited technique at first: raw physique, Divergent Fist and Black Flash',
      bio: 'A boy from Sendai with absurd physical strength and no interest in the occult, until his school’s Occult Club breaks the seal on a Special Grade cursed object: one of Sukuna’s twenty fingers. To save his upperclassmen and Megumi, he swallows the finger and survives, becoming the only known vessel able to hold the King of Curses. Jujutsu law sentences him to death; Satoru Gojo suspends the sentence until Yuji has eaten every finger, so that Sukuna dies with him.',
      role: 'The heart of the story. He carries his grandfather’s last request, to help people and not to die alone, into a world that keeps asking what a “proper death” is.',
      abilities: [
        { name: 'Superhuman Physique', jp: '身体能力', text: 'Strength, speed and durability far beyond a normal sorcerer, before any technique is added.' },
        { name: 'Divergent Fist', jp: '逕庭拳', text: 'His cursed energy lands a fraction after his fist, so each punch hits twice: first the blow, then the energy.' },
        { name: 'Black Flash', jp: '黒閃', text: 'When cursed energy meets a physical hit within one millionth of a second, space distorts and the blow lands with explosive force. The sparks flash black.' },
      ],
      signature: { label: 'Signature', name: 'Black Flash', jp: '黒閃' },
      relations: [
        { id: 'megumi', note: 'Classmate. The sorcerer who found him first.' },
        { id: 'nobara', note: 'Classmate.' },
        { id: 'gojo', note: 'Teacher, who suspended his execution.' },
        { id: 'sukuna', note: 'The curse living inside him.' },
        { id: 'nanami', note: 'Mentor on his first missions with Mahito.' },
        { id: 'mahito', note: 'His sworn enemy.' },
      ],
      classified: [
        'During the Shibuya Incident Sukuna takes control of his body, and Yuji has to live with the destruction that follows.',
        'The body of his mother was used by Kenjaku, the ancient sorcerer behind the Culling Game.',
        'In the Shinjuku Showdown he awakens a technique of his own and expands his own domain against Sukuna.',
      ],
    },
    {
      id: 'gojo', name: 'Satoru Gojo', nameJP: '五条 悟', glyph: '悟',
      epithet: 'The Strongest', group: 'Tokyo Jujutsu High · Teacher',
      image: 'assets/images/characters/gojo',
      theme: { key: 'infinity', primary: '#6fd3ff', secondary: '#e9f7ff', ink: '#02060c' },
      grade: 'Special Grade sorcerer', affiliation: 'Tokyo Jujutsu High (teacher) · Gojo clan', birthday: 'December 7',
      voice: { jp: 'Yuichi Nakamura', en: 'Kaiji Tang' },
      technique: 'Limitless (無下限呪術) with the Six Eyes',
      bio: 'Head of the Gojo clan and the first in four hundred years to be born with both the Six Eyes and the Limitless technique. His birth alone shifted the balance between sorcerers and curses. Flippant, untouchable and openly contemptuous of the jujutsu higher-ups, he teaches at Tokyo Jujutsu High because he wants to raise a generation strong enough to change the system.',
      role: 'The mentor who keeps the students alive, and the problem every villain has to solve first: how do you defeat the strongest?',
      abilities: [
        { name: 'Six Eyes', jp: '六眼', text: 'Eyes that read cursed energy in microscopic detail, letting him use the Limitless while wasting almost no energy.' },
        { name: 'Infinity', jp: '無下限', text: 'The Limitless made real: an infinity between him and anything approaching. Attacks slow down and never actually reach him.' },
        { name: 'Blue · Red · Hollow Purple', jp: '蒼 · 赫 · 茈', text: 'Blue pulls everything in. Red, the reversal, blasts it away. Merging the two creates Hollow Purple, an imaginary mass that erases what it passes through.' },
        { name: 'Reverse Cursed Technique', jp: '反転術式', text: 'Positive energy used to heal his own body, and to power the reversal behind Red.' },
      ],
      signature: { label: 'Domain Expansion', name: 'Unlimited Void', jp: '無量空処' },
      relations: [
        { id: 'geto', note: 'Best friend in their student days.' },
        { id: 'yuji', note: 'Student.' }, { id: 'megumi', note: 'Student; Gojo took him in as a child.' },
        { id: 'nobara', note: 'Student.' }, { id: 'yuta', note: 'Student, and a distant relative.' },
        { id: 'sukuna', note: 'The fight the whole story builds toward.' },
      ],
      classified: [
        'He is sealed inside the Prison Realm during the Shibuya Incident.',
        'Released during the Culling Game, he fights Sukuna in Shinjuku on December 24, 2018, and is killed by Sukuna’s World-Cutting Slash.',
      ],
    },
    {
      id: 'megumi', name: 'Megumi Fushiguro', nameJP: '伏黒 恵', glyph: '恵',
      epithet: 'Ten Shadows', group: 'Tokyo Jujutsu High · First-years',
      image: 'assets/images/characters/megumi',
      theme: { key: 'shadow', primary: '#4a74ff', secondary: '#a9bcff', ink: '#03040b' },
      grade: 'First-year student · Grade 2 sorcerer', affiliation: 'Tokyo Jujutsu High', birthday: 'December 22',
      voice: { jp: 'Yuma Uchida', en: 'Robbie Daymond' },
      technique: 'Ten Shadows Technique (十種影法術)',
      bio: 'A reserved, sharp first-year whom Gojo took under his wing when he was a child. Megumi inherited the Ten Shadows Technique, a prized Zen’in clan technique, and fights with shikigami summoned from his own shadow through hand signs. He is the sorcerer sent to retrieve Sukuna’s finger in Sendai, and the one who argues for keeping Yuji alive.',
      role: 'The tactician of the trio. He saves people selectively, by his own standard, and his technique hides a ceiling that both allies and enemies are waiting for him to reach.',
      abilities: [
        { name: 'Ten Shadows Technique', jp: '十種影法術', text: 'Ten shikigami, each called with its own hand sign and anchored to his shadow. A shikigami that is completely destroyed cannot be summoned again.' },
        { name: 'Shikigami', jp: '式神', text: 'Divine Dogs, Nue, Toad, Great Serpent, Max Elephant, Rabbit Escape, Round Deer, Piercing Ox, Tiger Funeral, and the one he has never tamed: Divine General Mahoraga.' },
        { name: 'Shadow storage', jp: '影', text: 'He keeps cursed tools inside his shadow and draws them mid-fight.' },
      ],
      signature: { label: 'Domain Expansion', name: 'Chimera Shadow Garden', jp: '嵌合暗翳庭' },
      relations: [
        { id: 'yuji', note: 'Classmate.' }, { id: 'nobara', note: 'Classmate.' },
        { id: 'gojo', note: 'Guardian and teacher.' }, { id: 'maki', note: 'Senior; both have Zen’in blood.' },
        { id: 'sukuna', note: 'The King of Curses takes a dangerous interest in him.' },
      ],
      classified: [
        'His father is Toji Fushiguro, the sorcerer killer from the Hidden Inventory arc.',
        'During the Culling Game, Sukuna moves out of Yuji and takes over Megumi’s body.',
      ],
    },
    {
      id: 'nobara', name: 'Nobara Kugisaki', nameJP: '釘崎 野薔薇', glyph: '釘',
      epithet: 'Straw Doll', group: 'Tokyo Jujutsu High · First-years',
      image: 'assets/images/characters/nobara',
      theme: { key: 'nail', primary: '#ff3d6e', secondary: '#ffcf66', ink: '#11040a' },
      grade: 'First-year student · Grade 3 sorcerer', affiliation: 'Tokyo Jujutsu High', birthday: 'August 7',
      voice: { jp: 'Asami Seto', en: 'Anne Yatco' },
      technique: 'Straw Doll Technique (芻霊呪法)',
      bio: 'A first-year who left her small countryside village for Tokyo on her own terms. Blunt, stylish and fearless, she refuses to shrink herself for anyone. She fights with a hammer, nails and a straw doll, turning the old curse-doll ritual into a front-line weapon.',
      role: 'The fire of the trio. Her technique can wound a target she is not even touching, and she never hides behind the boys.',
      abilities: [
        { name: 'Straw Doll Technique', jp: '芻霊呪法', text: 'Nails charged with her cursed energy, driven home with her hammer.' },
        { name: 'Resonance', jp: '共鳴り', text: 'A nail through a straw doll and a piece of the target, such as a severed part or blood, sends the damage straight into the target’s body.' },
        { name: 'Hairpin', jp: '簪', text: 'Nails already embedded around the battlefield burst with cursed energy at once.' },
      ],
      signature: { label: 'Signature', name: 'Resonance', jp: '共鳴り' },
      relations: [
        { id: 'yuji', note: 'Classmate.' }, { id: 'megumi', note: 'Classmate.' },
        { id: 'gojo', note: 'Teacher.' }, { id: 'maki', note: 'Senior she admires.' },
        { id: 'mahito', note: 'The curse she faces in Shibuya.' },
      ],
      classified: [
        'Mahito hits her with Idle Transfiguration during the Shibuya Incident, and her fate is left uncertain for a long time.',
        'She returns in the Shinjuku Showdown and lands a Resonance on Sukuna.',
      ],
    },
    {
      id: 'sukuna', name: 'Ryomen Sukuna', nameJP: '両面 宿儺', glyph: '宿',
      epithet: 'King of Curses', group: 'Curses',
      image: 'assets/images/characters/sukuna',
      theme: { key: 'cleave', primary: '#e0112b', secondary: '#ff6a3d', ink: '#0b0203' },
      grade: 'King of Curses · his fingers are Special Grade cursed objects', affiliation: 'None', birthday: 'Unknown (a sorcerer of the Heian era)',
      voice: { jp: 'Junichi Suwabe', en: 'Ray Chase' },
      technique: 'Shrine (御廚子)',
      bio: 'A sorcerer from the golden age of jujutsu, a thousand years ago, so monstrous that he was remembered as a curse. After his death his twenty fingers could not be destroyed, so they were scattered and sealed as Special Grade cursed objects. Now he lives inside Yuji: amused, patient, and ready to take over whenever the boy is weak.',
      role: 'The shadow over every page. The final enemy is not waiting in a distant castle: he is already inside the protagonist.',
      abilities: [
        { name: 'Dismantle', jp: '解', text: 'His default slash, for inanimate things: invisible cuts sent across distance.' },
        { name: 'Cleave', jp: '捌', text: 'A slash for living targets that adjusts itself to the target’s toughness and cursed energy, and cuts it down in one stroke.' },
        { name: 'Divine Flame', jp: '竈 · 開', text: 'Rarely shown: “Open”. Fire drawn back like a bow and loosed as an arrow.' },
        { name: 'Reverse Cursed Technique', jp: '反転術式', text: 'He heals himself, and his vessel, at will.' },
      ],
      signature: { label: 'Domain Expansion', name: 'Malevolent Shrine', jp: '伏魔御廚子' },
      relations: [
        { id: 'yuji', note: 'His vessel.' }, { id: 'megumi', note: 'The sorcerer he is interested in.' },
        { id: 'gojo', note: 'The strongest of the modern era.' }, { id: 'mahito', note: 'A curse who touched the wrong soul.' },
      ],
      classified: [
        'During the Culling Game he leaves Yuji and takes over Megumi’s body.',
        'He kills Satoru Gojo in the Shinjuku Showdown, and is finally defeated at its end.',
      ],
    },
    {
      id: 'yuta', name: 'Yuta Okkotsu', nameJP: '乙骨 憂太', glyph: '憂',
      epithet: 'Special Grade', group: 'Tokyo Jujutsu High · Second-years',
      image: 'assets/images/characters/yuta',
      theme: { key: 'copy', primary: '#c6d3ff', secondary: '#ff4f9a', ink: '#05050c' },
      grade: 'Special Grade sorcerer', affiliation: 'Tokyo Jujutsu High', birthday: 'March 7',
      voice: { jp: 'Megumi Ogata', en: 'Kayli Mills' },
      technique: 'Copy (模倣) · Rika',
      bio: 'The protagonist of Jujutsu Kaisen 0. As a child he was haunted by Rika Orimoto, his childhood friend who became a monstrous cursed spirit after her death. Gojo brought the terrified boy to Jujutsu High, where he learned to control the Queen of Curses and became one of only four Special Grade sorcerers.',
      role: 'Proof of what a sorcerer can become, and the ace the students rely on when the jujutsu world falls apart.',
      abilities: [
        { name: 'Copy', jp: '模倣', text: 'With Rika’s help he copies other sorcerers’ techniques, such as Inumaki’s Cursed Speech.' },
        { name: 'Rika', jp: '里香', text: 'A colossal reserve of cursed energy and a shikigami-like curse that fights at his side for a limited time.' },
        { name: 'Reverse Cursed Technique', jp: '反転術式', text: 'He can heal himself and others.' },
      ],
      signature: { label: 'Domain Expansion', name: 'Authentic Mutual Love', jp: '真贋相愛' },
      relations: [
        { id: 'gojo', note: 'Teacher, and a distant relative.' },
        { id: 'maki', note: 'Classmate.' }, { id: 'toge', note: 'Classmate.' },
        { id: 'geto', note: 'His enemy in the Night Parade of a Hundred Demons.' },
        { id: 'yuji', note: 'Ordered to execute him after Shibuya.' },
      ],
      classified: [
        'In the Shinjuku Showdown he uses a copied technique to move into Gojo’s body and keep fighting Sukuna.',
      ],
    },
    {
      id: 'maki', name: 'Maki Zen’in', nameJP: '禪院 真希', glyph: '真',
      epithet: 'Heavenly Restriction', group: 'Tokyo Jujutsu High · Second-years',
      image: 'assets/images/characters/maki',
      theme: { key: 'tool', primary: '#9bd45a', secondary: '#f1f5d0', ink: '#060904' },
      grade: 'Second-year student', affiliation: 'Tokyo Jujutsu High · Zen’in clan', birthday: 'January 20',
      voice: { jp: 'Mikako Komatsu', en: 'Allegra Clark' },
      technique: 'None: Heavenly Restriction',
      bio: 'Born into the Zen’in clan with almost no cursed energy, she is treated as worthless by a family that values only techniques. She needs special glasses even to see curses. Maki left to become a sorcerer anyway, fighting with cursed tools and a body far stronger than a normal human’s.',
      role: 'The student who wins without the thing everyone says matters most, and one of the story’s fiercest fighters.',
      abilities: [
        { name: 'Heavenly Restriction', jp: '天与呪縛', text: 'A body bound at birth: almost no cursed energy, traded for superhuman physical ability.' },
        { name: 'Cursed Tools', jp: '呪具', text: 'Weapons that carry cursed energy, so that she can exorcise curses with her own skill.' },
      ],
      signature: { label: 'Signature', name: 'Heavenly Restriction', jp: '天与呪縛' },
      relations: [
        { id: 'yuta', note: 'Classmate.' }, { id: 'toge', note: 'Classmate.' },
        { id: 'megumi', note: 'Junior with Zen’in blood.' }, { id: 'nobara', note: 'Junior.' },
      ],
      classified: [
        'After the Shibuya Incident, the loss of her twin sister Mai completes her Heavenly Restriction, and she wipes out the Zen’in clan.',
      ],
    },
    {
      id: 'toge', name: 'Toge Inumaki', nameJP: '狗巻 棘', glyph: '棘',
      epithet: 'Cursed Speech', group: 'Tokyo Jujutsu High · Second-years',
      image: 'assets/images/characters/toge',
      theme: { key: 'speech', primary: '#b892ff', secondary: '#f0e6ff', ink: '#07040c' },
      grade: 'Semi-Grade 1 sorcerer', affiliation: 'Tokyo Jujutsu High · Inumaki clan', birthday: 'October 23',
      voice: { jp: 'Koki Uchiyama', en: 'Xander Mobus' },
      technique: 'Cursed Speech (呪言)',
      bio: 'An heir of the Inumaki clan whose words are a cursed technique. Anything he says with intent can become a command, so in daily life he only speaks in rice-ball fillings, such as salmon or bonito flakes, to avoid cursing anyone by accident. His clan’s mark, the snake and fangs, sits at the corners of his mouth and on his tongue.',
      role: 'The quiet, kind classmate whose single word can stop a battlefield.',
      abilities: [
        { name: 'Cursed Speech', jp: '呪言', text: 'Commands like “Don’t move” or “Blast away” force their target to obey. The stronger the target, the harder the backlash on his throat.' },
        { name: 'Rice-ball vocabulary', jp: 'おにぎりの具', text: 'Salmon, bonito flakes, kelp, tuna mayo: the safe words he uses to talk.' },
      ],
      signature: { label: 'Signature', name: 'Cursed Speech', jp: '呪言' },
      relations: [
        { id: 'yuta', note: 'Classmate; Yuta copies his technique.' }, { id: 'maki', note: 'Classmate.' },
        { id: 'gojo', note: 'Teacher.' },
      ],
      classified: [ 'He loses his left arm during the Shibuya Incident.' ],
    },
    {
      id: 'panda', name: 'Panda', nameJP: 'パンダ', glyph: '骸',
      epithet: 'Abrupt Mutated Cursed Corpse', group: 'Tokyo Jujutsu High · Second-years',
      image: 'assets/images/characters/panda',
      theme: { key: 'corpse', primary: '#e8e8e8', secondary: '#7d8cff', ink: '#050608' },
      grade: 'Second-year student · Grade 2 sorcerer', affiliation: 'Tokyo Jujutsu High', birthday: '—',
      voice: { jp: 'Tomokazu Seki', en: 'Matthew David Rudd' },
      technique: 'A cursed corpse with three cores',
      bio: 'Not a panda at all: a cursed corpse created by Principal Masamichi Yaga, and the only one of its kind with a mind and feelings of its own. Panda is a second-year at Tokyo Jujutsu High, a classmate of Maki, Toge and Yuta, and probably the most easygoing student in the school.',
      role: 'The warm, funny big brother of the student body, and proof that something born from cursed techniques can still be someone.',
      abilities: [
        { name: 'Cursed Corpse', jp: '呪骸', text: 'A body animated by cursed energy rather than flesh, with three separate cores inside.' },
        { name: 'Gorilla Core · Drumming Beat', jp: 'ゴリラ核', text: 'Switching to his gorilla core unlocks a punch whose shock passes straight through the target’s defence.' },
      ],
      signature: { label: 'Signature', name: 'Drumming Beat', jp: 'ドラミングビート' },
      relations: [
        { id: 'maki', note: 'Classmate.' }, { id: 'toge', note: 'Classmate.' },
        { id: 'yuta', note: 'Classmate.' }, { id: 'gojo', note: 'Teacher.' },
      ],
      classified: [ 'After the Shibuya Incident, his creator Masamichi Yaga is sentenced to death by the jujutsu higher-ups.' ],
    },
    {
      id: 'choso', name: 'Choso', nameJP: '脹相', glyph: '血',
      epithet: 'Death Painting No. 1', group: 'Death Painting Wombs',
      image: 'assets/images/characters/choso',
      theme: { key: 'blood', primary: '#c2185b', secondary: '#ffb3c7', ink: '#0b0207' },
      grade: 'Incarnated Special Grade cursed object', affiliation: 'The Death Painting brothers', birthday: '—',
      voice: { jp: 'Daisuke Namikawa', en: 'Aleks Le' },
      technique: 'Blood Manipulation (赤血操術)',
      bio: 'The eldest of the nine Death Painting Wombs, cursed foetuses created by Noritoshi Kamo from a human and a curse, and later brought into human bodies. Choso lives for his younger brothers, and he fights with the Kamo clan’s Blood Manipulation, which his half-curse body lets him use without running out of blood.',
      role: 'He arrives in Shibuya as Yuji’s enemy, then becomes convinced that Yuji is his little brother, and protects him from then on.',
      abilities: [
        { name: 'Blood Manipulation', jp: '赤血操術', text: 'Control over his own blood: shaping it, hardening it and firing it.' },
        { name: 'Piercing Blood', jp: '穿血', text: 'Blood compressed into a single point and fired faster than sound.' },
        { name: 'Convergence · Supernova', jp: '百斂 · 超新星', text: 'Compressed spheres of blood that he detonates into a storm of blood bullets.' },
      ],
      signature: { label: 'Signature', name: 'Piercing Blood', jp: '穿血' },
      relations: [
        { id: 'yuji', note: 'His enemy in Shibuya, then the brother he protects.' },
        { id: 'mahito', note: 'An uneasy ally at first.' },
      ],
      classified: [ 'He gives his life protecting Yuji during the Shinjuku Showdown.' ],
    },
    {
      id: 'nanami', name: 'Kento Nanami', nameJP: '七海 建人', glyph: '七',
      epithet: 'Grade 1 Sorcerer', group: 'Jujutsu sorcerers',
      image: 'assets/images/characters/nanami',
      theme: { key: 'ratio', primary: '#f2c14e', secondary: '#fff4d6', ink: '#0b0904' },
      grade: 'Grade 1 sorcerer', affiliation: 'Jujutsu sorcerers', birthday: 'July 3',
      voice: { jp: 'Kenjiro Tsuda', en: 'David Vincent' },
      technique: 'Ratio Technique (十劃呪法)',
      bio: 'Gojo’s junior at Jujutsu High, who quit jujutsu to work as a salaryman and came back because he found the job meant more than an office. He treats sorcery as labour: precise, professional, and finished on time.',
      role: 'The adult in the room. A steady mentor for Yuji during the Mahito arc.',
      abilities: [
        { name: 'Ratio Technique', jp: '十劃呪法', text: 'He divides a target into ten parts and creates a weak point at the 7:3 ratio; a hit there is always critical.' },
        { name: 'Overtime', jp: '時間外労働', text: 'A binding vow: he limits his work hours, and past them his cursed energy grows stronger.' },
        { name: 'Collapse', jp: '瓦落瓦落', text: 'An extension of his technique that brings down whatever surrounds the struck point.' },
      ],
      signature: { label: 'Signature', name: 'Ratio Technique', jp: '十劃呪法' },
      relations: [
        { id: 'yuji', note: 'He mentors him.' }, { id: 'gojo', note: 'His senior at school.' },
        { id: 'mahito', note: 'The curse he hunts.' },
      ],
      classified: [ 'He dies at Mahito’s hands during the Shibuya Incident.' ],
    },
    {
      id: 'mahito', name: 'Mahito', nameJP: '真人', glyph: '魂',
      epithet: 'Special Grade Curse', group: 'Curses',
      image: 'assets/images/characters/mahito',
      theme: { key: 'soul', primary: '#5fd3c9', secondary: '#c9fff6', ink: '#020a0a' },
      grade: 'Special Grade cursed spirit', affiliation: 'Allied with the disaster curses', birthday: '—',
      voice: { jp: 'Yoshitsugu Matsuoka', en: 'Lucien Dodge' },
      technique: 'Idle Transfiguration (無為転変)',
      bio: 'A curse born from the hatred and fear humans feel toward each other. Childlike, curious and utterly cruel, Mahito believes the soul is all that exists and that the body is just its shape, so he reshapes people by touching their souls.',
      role: 'Yuji’s nemesis: the curse that makes him question what it means to be human.',
      abilities: [
        { name: 'Idle Transfiguration', jp: '無為転変', text: 'By touching a soul he changes its shape, and the body follows.' },
        { name: 'Soul Multiplicity · Body Repel', jp: '多重魂 · 撥体', text: 'He fuses transfigured souls together and expels them as a single attack.' },
      ],
      signature: { label: 'Domain Expansion', name: 'Self-Embodiment of Perfection', jp: '自閉円頓裹' },
      relations: [
        { id: 'yuji', note: 'His nemesis.' }, { id: 'nanami', note: 'His victim in Shibuya.' },
        { id: 'nobara', note: 'He faces her in Shibuya.' }, { id: 'sukuna', note: 'Paid dearly for touching Yuji’s soul.' },
      ],
      classified: [ 'After Yuji defeats him at the end of the Shibuya Incident, Kenjaku absorbs him.' ],
    },
    {
      id: 'geto', name: 'Suguru Geto', nameJP: '夏油 傑', glyph: '傑',
      epithet: 'The Worst Curse User', group: 'Curse users',
      image: 'assets/images/characters/geto',
      theme: { key: 'spirits', primary: '#9a7cff', secondary: '#ffd1a1', ink: '#05040a' },
      grade: 'Special Grade curse user', affiliation: 'Formerly Tokyo Jujutsu High', birthday: 'February 3',
      voice: { jp: 'Takahiro Sakurai', en: 'Lex Lang' },
      technique: 'Cursed Spirit Manipulation (呪霊操術)',
      bio: 'Gojo’s best friend in their student days and one of the strongest sorcerers of his generation. After the events of the Hidden Inventory arc he turned against non-sorcerers, abandoned Jujutsu High in 2007 and became the most dangerous curse user alive.',
      role: 'The road Gojo did not take. In Jujutsu Kaisen 0 he declares the Night Parade of a Hundred Demons to get Rika.',
      abilities: [
        { name: 'Cursed Spirit Manipulation', jp: '呪霊操術', text: 'He defeats curses, swallows them and commands them afterwards as his own army.' },
        { name: 'Maximum: Uzumaki', jp: '極ノ番「うずまき」', text: 'He compresses many of his curses into a single concentrated blast.' },
      ],
      signature: { label: 'Signature', name: 'Night Parade of a Hundred Demons', jp: '百鬼夜行' },
      relations: [
        { id: 'gojo', note: 'His best friend.' }, { id: 'yuta', note: 'His enemy in Jujutsu Kaisen 0.' },
        { id: 'mahito', note: 'An ally, though not as it seems.' },
      ],
      classified: [ 'Gojo kills him after the Night Parade, and his body is later taken over by Kenjaku.' ],
    },
    {"id": "todo", "name": "Aoi Todo", "nameJP": "東堂 葵", "glyph": "葵", "epithet": "Grade 1 sorcerer", "group": "Kyoto Jujutsu High", "image": "assets/images/characters/todo", "theme": {"key": "energy", "primary": "#e5a64b", "secondary": "#f5e9d8", "ink": "#08090d"}, "grade": "Grade 1 sorcerer", "affiliation": "Kyoto Jujutsu High", "birthday": "—", "voice": {"jp": "Subaru Kimura", "en": "Xander Mobus"}, "technique": "Boogie Woogie", "bio": "A powerful Kyoto student who bonds with Yuji and swaps positions with targets using his technique.", "role": "A powerful Kyoto student who bonds with Yuji and swaps positions with targets using his technique.", "abilities": [{"name": "Boogie Woogie", "jp": "葵", "text": "A powerful Kyoto student who bonds with Yuji and swaps positions with targets using his technique."}], "signature": {"label": "Signature technique", "name": "Boogie Woogie", "jp": "葵"}, "relations": [{"id": "yuji", "note": "Connected character."}], "classified": ["Explore the character’s appearances in the series."]},
    {"id": "jogo", "name": "Jogo", "nameJP": "漏瑚", "glyph": "火", "epithet": "Special Grade cursed spirit", "group": "Curses", "image": "assets/images/characters/jogo", "theme": {"key": "energy", "primary": "#ff6541", "secondary": "#f5e9d8", "ink": "#08090d"}, "grade": "Special Grade cursed spirit", "affiliation": "Curses", "birthday": "—", "voice": {"jp": "Shigeru Chiba", "en": "Michael Sorich"}, "technique": "Disaster Flames", "bio": "A disaster curse associated with volcanoes and fire, allied with Mahito and Hanami.", "role": "A disaster curse associated with volcanoes and fire, allied with Mahito and Hanami.", "abilities": [{"name": "Disaster Flames", "jp": "火", "text": "A disaster curse associated with volcanoes and fire, allied with Mahito and Hanami."}], "signature": {"label": "Signature technique", "name": "Disaster Flames", "jp": "火"}, "relations": [{"id": "mahito", "note": "Connected character."}], "classified": ["Explore the character’s appearances in the series."]},
    {"id": "hanami", "name": "Hanami", "nameJP": "花御", "glyph": "花", "epithet": "Special Grade cursed spirit", "group": "Curses", "image": "assets/images/characters/hanami", "theme": {"key": "energy", "primary": "#a7d46c", "secondary": "#f5e9d8", "ink": "#08090d"}, "grade": "Special Grade cursed spirit", "affiliation": "Curses", "birthday": "—", "voice": {"jp": "Atsuko Tanaka", "en": "Marie Westbrook"}, "technique": "Disaster Plants", "bio": "A disaster curse born from humanity’s fear of forests, wielding plant-based cursed techniques.", "role": "A disaster curse born from humanity’s fear of forests, wielding plant-based cursed techniques.", "abilities": [{"name": "Disaster Plants", "jp": "花", "text": "A disaster curse born from humanity’s fear of forests, wielding plant-based cursed techniques."}], "signature": {"label": "Signature technique", "name": "Disaster Plants", "jp": "花"}, "relations": [{"id": "jogo", "note": "Connected character."}], "classified": ["Explore the character’s appearances in the series."]},
  ];

  /* --------------------------------------------------------------------------
     ARCS — each official key visual supplied by the site owner is the window
     of its arc, and lists that arc's episodes (titles and Japanese air dates
     from the series' episode list). `poster` = key in YAC_ART.scenes.
     ------------------------------------------------------------------------ */
  const ARCS = [
    {
      id: 'cursed-womb', poster: 'banner', season: 'Season 1', jp: '呪胎戴天編', name: 'The Cursed Womb', range: 'Episodes 1 – 5', aired: 'Oct 2020',
      text: 'A rotting finger, a boy who swallows it, and a sentence of death postponed. The world of curses opens.',
      episodes: [[1, 'Ryomen Sukuna', 'Oct 3, 2020'], [2, 'For Myself', 'Oct 10, 2020'], [3, 'Girl of Steel', 'Oct 17, 2020'], [4, 'Curse Womb Must Die', 'Oct 24, 2020'], [5, 'Curse Womb Must Die -II-', 'Oct 31, 2020']],
    },
    {
      id: 'small-fry', poster: 'energy', season: 'Season 1', jp: '幼魚と逆罰編', name: 'Small Fry and Reverse Retribution', range: 'Episodes 6 – 13', aired: 'Nov – Dec 2020',
      text: 'Yuji meets Nanami, a lonely boy named Junpei, and the curse that reshapes souls: Mahito.',
      episodes: [[6, 'After Rain', 'Nov 7, 2020'], [7, 'Assault', 'Nov 14, 2020'], [8, 'Boredom', 'Nov 21, 2020'], [9, 'Small Fry and Reverse Retribution', 'Nov 28, 2020'], [10, 'Idle Transfiguration', 'Dec 5, 2020'], [11, 'Narrow-minded', 'Dec 12, 2020'], [12, 'To You, Someday', 'Dec 19, 2020'], [13, 'Tomorrow', 'Dec 26, 2020']],
    },
    {
      id: 'kyoto', poster: 'kyoto', season: 'Season 1', jp: '京都姉妹校交流会編', name: 'Kyoto Sister School Exchange Event', range: 'Episodes 14 – 21', aired: 'Jan – Mar 2021',
      text: 'Tokyo against Kyoto in a “friendly” exchange event, until the curses crash the party.',
      episodes: [[14, 'Kyoto Sister School Exchange Event – Group Battle 0', 'Jan 16, 2021'], [15, 'Kyoto Sister School Exchange Event – Group Battle 1', 'Jan 23, 2021'], [16, 'Kyoto Sister School Exchange Event – Group Battle 2', 'Jan 30, 2021'], [17, 'Kyoto Sister School Exchange Event – Group Battle 3', 'Feb 6, 2021'], [18, 'Sage', 'Feb 13, 2021'], [19, 'Black Flash', 'Feb 20, 2021'], [20, 'Nonstandard', 'Feb 27, 2021'], [21, 'Jujutsu Koshien', 'Mar 6, 2021']],
    },
    {
      id: 'origin', poster: 'high', season: 'Season 1', jp: '起首雷同編', name: 'The Origin of Blind Obedience', range: 'Episodes 22 – 24', aired: 'Mar 2021',
      text: 'The first-years take a mission together, and the Death Painting brothers enter the story.',
      episodes: [[22, 'The Origin of Blind Obedience', 'Mar 13, 2021'], [23, 'The Origin of Blind Obedience – 2', 'Mar 20, 2021'], [24, 'Accomplices', 'Mar 27, 2021']],
    },
    {
      id: 'hidden-inventory', poster: 'domain', season: 'Season 2', jp: '懐玉・玉折', name: 'Hidden Inventory / Premature Death', range: 'Episodes 25 – 29', aired: 'Jul – Aug 2023',
      text: '2006. Two students, Satoru Gojo and Suguru Geto, are given one mission that splits their paths for good.',
      episodes: [[25, 'Hidden Inventory', 'Jul 6, 2023'], [26, 'Hidden Inventory 2', 'Jul 13, 2023'], [27, 'Hidden Inventory 3', 'Jul 20, 2023'], [28, 'Hidden Inventory 4', 'Jul 27, 2023'], [29, 'Premature Death', 'Aug 3, 2023']],
    },
    {
      id: 'shibuya', poster: 'shibuya', season: 'Season 2', jp: '渋谷事変', name: 'Shibuya Incident', range: 'Episodes 30 – 47', aired: 'Aug – Dec 2023',
      text: 'October 31, 2018. A Curtain falls over Shibuya, and nothing in the jujutsu world is the same afterwards.',
      episodes: [[30, 'It’s Like That', 'Aug 31, 2023'], [31, 'Evening Festival', 'Sep 7, 2023'], [32, 'The Shibuya Incident', 'Sep 15, 2023'], [33, 'Shibuya Incident – Gate, Open', 'Sep 22, 2023'], [34, 'Pandemonium', 'Sep 29, 2023'], [35, 'Seance', 'Oct 6, 2023'], [36, 'Dull Knife', 'Oct 12, 2023'], [37, 'Red Scale', 'Oct 19, 2023'], [38, 'Fluctuations', 'Oct 26, 2023'], [39, 'Fluctuations, Part 2', 'Nov 2, 2023'], [40, 'Thunderclap', 'Nov 9, 2023'], [41, 'Thunderclap, Part 2', 'Nov 16, 2023'], [42, 'Right and Wrong', 'Nov 23, 2023'], [43, 'Right and Wrong, Part 2', 'Nov 30, 2023'], [44, 'Right and Wrong, Part 3', 'Dec 7, 2023'], [45, 'Metamorphosis', 'Dec 14, 2023'], [46, 'Metamorphosis, Part 2', 'Dec 22, 2023'], [47, 'Shibuya Incident – Gate, Close', 'Dec 28, 2023']],
    },
    {
      id: 'culling-game', poster: 'culling', season: 'Season 3', jp: '死滅回游 前編', name: 'The Culling Game, Part 1', range: 'Episodes 48 – 59', aired: 'Jan – Mar 2026',
      text: 'A nationwide death game begins. To save one life, the students have to step inside and play.',
      episodes: [
        [48, 'Execution', 'Jan 9, 2026'], [49, 'One More Time', 'Jan 9, 2026'],
        [50, 'About the Culling Game', 'Jan 16, 2026'], [51, 'Perfect Preparation', 'Jan 23, 2026'],
        [52, 'Fever', 'Jan 30, 2026'], [53, 'Cog', 'Feb 6, 2026'],
        [54, 'Tokyo No. 1 Colony Part 1', 'Feb 13, 2026'], [55, 'Tokyo No. 1 Colony Part 2', 'Feb 27, 2026'],
        [56, 'Tokyo No. 1 Colony Part 3', 'Mar 6, 2026'], [57, 'Tokyo No. 1 Colony Part 4', 'Mar 13, 2026'],
        [58, 'Tokyo No. 1 Colony Part 5', 'Mar 20, 2026'], [59, 'Sendai Colony', 'Mar 27, 2026']
      ],
    },
  ];

  /* --------------------------------------------------------------------------
     SCENE_IMAGES — official key visuals provided by the site owner.
     Each entry: path without extension; the code loads <path>.webp and, on
     small screens, <path>-sm.webp.  `focus` = point of interest in 0..1 UV.
     ------------------------------------------------------------------------ */
  const SCENE_IMAGES = {
    shibuya: { src: 'assets/images/shibuya/shibuya-incident-sukuna', w: 1500, h: 2120, label: '渋谷事変 key visual (宿儺 ver.)', vanish: [0.5, 0.50] },
    energy: { src: 'assets/images/backgrounds/vengeful-cursed-womb', w: 1500, h: 2107, label: '幼魚と逆罰編 key visual' },
    high: { src: 'assets/images/backgrounds/first-years', w: 1500, h: 2121, label: '起首雷同編 key visual' },
    domain: { src: 'assets/images/backgrounds/hidden-inventory', w: 1500, h: 2121, label: '懐玉・玉折 key visual' },
  };

  /* --------------------------------------------------------------------------
     LOCATIONS — image map hotspots. Coordinates are in the natural pixel space
     of assets/maps/japan-mission-map.webp (1600 × 1000) and are generated from
     real longitude/latitude (Natural Earth, public domain). See maps/README.
     ------------------------------------------------------------------------ */
  const LOCATIONS = [
    { id: 'sendai', name: 'Sugisawa Municipal High School No. 3', place: 'Sendai, Miyagi', kanji: '仙台', lonlat: [140.8694, 38.2682],
      text: 'Yuji’s school. Its Occult Club breaks the seal on Sukuna’s finger, and the story begins.', arc: 'Cursed Womb' },
    { id: 'tokyo-high', name: 'Tokyo Jujutsu High', place: 'Tokyo (location concealed)', kanji: '高専', lonlat: [139.36, 35.66], fictional: true,
      text: 'Officially a private religious school. Hidden in the hills of Tokyo and protected by Master Tengen’s barriers.', arc: 'Throughout' },
    { id: 'shibuya', name: 'Shibuya', place: 'Shibuya, Tokyo', kanji: '渋谷', lonlat: [139.7016, 35.658],
      text: 'October 31, 2018. A Curtain falls over the station area and the trap closes around Satoru Gojo.', arc: 'Shibuya Incident' },
    { id: 'shinjuku', name: 'Shinjuku', place: 'Shinjuku, Tokyo', kanji: '新宿', lonlat: [139.7006, 35.6896],
      text: 'December 24, 2018. The evacuated district becomes the battlefield of the Shinjuku Showdown.', arc: 'Shinjuku Showdown' },
    { id: 'kyoto', name: 'Kyoto Jujutsu High', place: 'Kyoto', kanji: '京都', lonlat: [135.7681, 35.0116],
      text: 'The sister school, closer to the old clans and the conservative higher-ups. Its students clash with Tokyo in the Goodwill Event.', arc: 'Kyoto Goodwill Event' },
    { id: 'okinawa', name: 'Okinawa', place: 'Naha, Okinawa', kanji: '沖縄', lonlat: [127.6809, 26.2124],
      text: '2006. Gojo and Geto escort Riko Amanai to the beach, a few days of sunlight before everything changes.', arc: 'Hidden Inventory' },
  ];

  /* CURSED_OBJECTS — canonical cursed objects and tools (random element) */
  const CURSED_OBJECTS = [
    { name: 'Sukuna’s Finger', jp: '両面宿儺の指', grade: 'Special Grade cursed object', text: 'One of twenty. Indestructible, sealed, and hungry: each one eaten gives the King of Curses back a piece of his power.' },
    { name: 'Prison Realm', jp: '獄門疆', grade: 'Special Grade cursed object', text: 'A living barrier made from the remains of the monk Genshin. It can seal anything, even the strongest.' },
    { name: 'Inverted Spear of Heaven', jp: '天逆鉾', grade: 'Special Grade cursed tool', text: 'A short blade that forcibly cancels any cursed technique it touches.' },
    { name: 'Playful Cloud', jp: '游雲', grade: 'Special Grade cursed tool', text: 'A three-section staff with no technique of its own: its power depends entirely on the wielder’s strength.' },
    { name: 'Split Soul Katana', jp: '釈魂刀', grade: 'Special Grade cursed tool', text: 'A blade that cuts the soul directly, ignoring how hard the body is.' },
    { name: 'Death Painting Wombs', jp: '呪胎九相図', grade: 'Special Grade cursed objects', text: 'Nine cursed wombs born of a human and a curse, kept by Jujutsu High for over a century.' },
    { name: 'Black Rope', jp: '黒縄', grade: 'Cursed tool', text: 'A rope woven to scramble and erase cursed techniques it touches.' },
    { name: 'Dragon-Bone', jp: '龍骨', grade: 'Special Grade cursed tool', text: 'A sword that stores the impact it receives and releases it on the next strike.' },
  ];

  /* LOW_GRADE — the random apparitions that roam the page (canonical curse grades) */
  const APPARITIONS = [
    { glyph: '蠅', name: 'Fly Head', jp: '蠅頭', grade: 'Grade 4', text: 'The weakest kind of curse, swarming wherever people gather.' },
    { glyph: '呪', name: 'Cursed Spirit', jp: '呪霊', grade: 'Grade 3', text: 'Born from the fear that collects in crowded places.' },
    { glyph: '残', name: 'Residuals', jp: '残穢', grade: 'Trace', text: 'Leftover cursed energy: the trail sorcerers follow.' },
  ];

  /* SHIKIGAMI — Ten Shadows (Megumi) */
  const SHIKIGAMI = [
    { id: 'dogs', name: 'Divine Dogs', jp: '玉犬', text: 'A pair of wolf-dogs for tracking and attack. His first shikigami.' },
    { id: 'nue', name: 'Nue', jp: '鵺', text: 'A winged shikigami that flies and strikes with electricity.' },
    { id: 'toad', name: 'Toad', jp: '蝦蟇', text: 'Its long tongue pulls allies to safety or holds enemies in place.' },
    { id: 'serpent', name: 'Great Serpent', jp: '大蛇', text: 'Bursts up from the ground to swallow its target.' },
    { id: 'elephant', name: 'Max Elephant', jp: '満象', text: 'An enormous shikigami that floods the field with water.' },
    { id: 'rabbit', name: 'Rabbit Escape', jp: '脱兎', text: 'Swarms of rabbits for cover and distraction.' },
    { id: 'deer', name: 'Round Deer', jp: '円鹿', text: 'Its positive energy can heal and cancel techniques.' },
    { id: 'ox', name: 'Piercing Ox', jp: '貫牛', text: 'Charges in a straight line: the longer the run, the harder the hit.' },
    { id: 'tiger', name: 'Tiger Funeral', jp: '虎葬', text: 'A fighting shikigami of the Ten Shadows.' },
    { id: 'mahoraga', name: 'Divine General Mahoraga', jp: '魔虚羅', text: 'The strongest of the ten, never tamed. The wheel above its head turns as it adapts to any phenomenon.' },
  ];

  /* DOMAINS — used by the climax */
  const DOMAINS = {
    void: { owner: 'gojo', name: 'Unlimited Void', jp: '無量空処', hand: 'Close the barrier',
      text: 'Inside Gojo’s domain the target receives infinite information: every perception, without end, at once. Unable to process any of it, they can do nothing.' },
    shrine: { owner: 'sukuna', name: 'Malevolent Shrine', jp: '伏魔御廚子', hand: 'No barrier needed',
      text: 'Sukuna does not close a barrier at all. His domain is drawn onto reality itself, and Dismantle and Cleave rain down on everything within its range until nothing is left.' },
  };

  window.YAC = window.YAC || {};
  Object.assign(window.YAC, { SHOW, CHARACTERS, ARCS, SCENE_IMAGES, LOCATIONS, CURSED_OBJECTS, APPARITIONS, SHIKIGAMI, DOMAINS });
})();

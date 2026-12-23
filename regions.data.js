/* regions.data.js: the words and prices on /us/ and /uae/, and the sample
   businesses under them. build-regions.js turns this into pages.

   Prices, budgets and phone rules are also in worker/src/lead.js, because the
   Worker cannot read this file; test/regions.test.js fails if the two differ.
   The sample businesses are invented. No reviews, ratings, years in business or
   client counts: a prospect should be able to believe everything on the page.
   US numbers are 555-01xx, the range kept for fiction. The UAE has no such
   range, so those are zeros; demo.js switches every sample number off anyway. */
'use strict';

/* An item is [name, description, price] or [name, description, price, minutes]. */
const US = {
  code: 'us', slug: 'us', lang: 'en-US', locale: 'en_US', country: 'United States', cc: 'US', currency: 'USD', cur: '$', tld: '.com',
  where: 'the US',
  title: 'Websites for US Small Businesses, from $699 | Netloom',
  desc: 'See your new website before you pay a cent. Netloom builds sites for US restaurants, salons and local shops: from $699, live in 5–7 days, your price fixed in writing.',
  zero: 'a cent', starter: 699, business: 1199, premium: 1999, custom: 4999, care: 69,
  persona: "Maggie's Table", personCity: 'Austin', personName: 'Maggie Ellis', personMail: 'maggie@yourshop.com',
  whatsapp: false,
  phoneLabel: 'Phone number', phoneHint: '(512) 555-0142', phoneErr: 'Add a 10-digit US phone number.',
  phonePattern: '^(\\+?1[\\s.\\-]?)?\\(?[2-9][0-9]{2}\\)?[\\s.\\-]?[2-9][0-9]{2}[\\s.\\-]?[0-9]{4}$',
  low: 'Under $500', lowAt: '$500',
  budgets: { '10-25': '$500 – $1,200', '25-50': '$1,200 – $2,500', '50-150': '$2,500 – $7,500', '150+': '$7,500 +' },
  next: 'Next, we email you within one working day to set up the 30-minute call.',
  types: ['Restaurant / Café / Food truck', 'Salon / Spa / Barber', 'Yoga / Gym / Fitness', 'Home services / Contractor', 'Shop / Boutique', 'Clinic / Dental / Wellness', 'Real estate', 'Professional services', 'Online store', 'Other'],
  example: "Maggie's Table, Austin. We want people to see the menu, find us and ask for a table. We have an Instagram page and our own photos.",
  facts: {
    clock: 'India is 9½ to 13½ hours ahead of you, depending on your time zone and the season. You write in the afternoon, we work while you sleep, and you hear back within one working day. Calls are early in your morning or in your evening.',
    domain: 'A .com runs roughly $12–$25 a year, and hosting from nothing to about $20 a month, because a simple site often runs free.',
    contact: 'Tap-to-call button',
    call: 'On Google Meet or by phone.'
  },
  faqs: [
    ['Are you really in India? How does that work?', 'Yes. We are a small studio in India and we say so up front. The first call is on Google Meet, in your morning or your evening. After that you get a private link to your site, you send changes by email, and most of them are waiting for you the next morning.'],
    ['How do I pay?', 'Nothing is due for the first call or for your homepage. If you want us to go ahead, half starts the rest of the build and the other half is due before the site goes live. We invoice in US dollars, and we agree the payment method with you in writing before the first payment.'],
    ['Will my site be accessible (ADA)?', 'We build to the common basics of the WCAG guidelines: readable contrast, labeled forms, keyboard navigation and alt text on images. That is good practice, not a legal certificate, and we would rather tell you that than promise you compliance.']
  ],
  samples: [
    {
      key: 'restaurant', label: 'Restaurant', name: 'Harvest Lane', kind: 'Restaurant', theme: 'theme-ember', icon: 'fa-solid fa-utensils',
      card: 'Menu with prices, hours, map and table requests.', match: 'restaurant|cafe|café|kitchen|table|grill|diner|bakery|bbq|pizza|taco|food|bar|coffee|juice|deli|bistro',
      place: 'South Lamar, Austin', addr: 'South Lamar Boulevard<br>Austin, TX', map: 'South Lamar Boulevard, Austin, TX',
      tel: '+15125550142', phone: '(512) 555-0142', mail: 'hello@harvestlane.example', hours: 'Tue–Sun, 8 AM – 9 PM', spec: 'Tue-Sun 08:00-21:00', closed: 'Closed Monday',
      travel: 'Street parking on South Lamar<br>Bike rack by the patio',
      cta: 'Reserve a table', ctaIcon: 'fa-solid fa-calendar-check',
      h1: 'Breakfast, burgers<br>and a <em>good</em> table.', sub: 'All-day cooking from a short menu. Come early for pancakes, stay late for the wood grill.',
      meta: [['Best for', 'Brunch & family dinners'], ['Open', 'Tue–Sun 8–9'], ['Seating', 'Inside & patio']],
      hero: 'us-table', heroAlt: 'Breakfast plates and coffee on a wooden table',
      offer: ['What people come for', 'Three plates we <em>never</em> take off', 'The rest of the menu moves with the season. These stay.'],
      features: [
        ['us-pancakes', 'Buttermilk pancakes', 'A stack of three, maple syrup and whatever fruit is good this week. $13'],
        ['us-burger', 'The Lane burger', 'Two smashed patties, cheddar, pickles and house sauce on a potato bun. $16'],
        ['us-salad', 'Market salad', 'Greens, seasonal vegetables, seeds and a lemon dressing. $14']
      ],
      page: { file: 'menu.html', nav: 'Menu', eyebrow: 'All day', h1: 'The <em>menu</em>', p: 'Short on purpose. Tell us about allergies when you order and we will work around them.', chips: ['<strong>V</strong> vegetarian', '<strong>GF</strong> gluten-free on request', 'Kids’ plates <strong>$8</strong>'] },
      style: 'menu',
      sections: [
        ['Mornings, until 2 PM', 'fa-solid fa-mug-hot', [['Buttermilk pancakes', 'Three to a stack, maple syrup, seasonal fruit. V', '$13'], ['Avocado and egg toast', 'Sourdough, soft egg, chili flakes, lemon. V', '$14'], ['The Lane plate', 'Two eggs any way, bacon or greens, potatoes, toast.', '$16'], ['Granola bowl', 'Oats, yogurt, honey and berries. V', '$11']]],
        ['Lunch and dinner', 'fa-solid fa-utensils', [['The Lane burger', 'Two smashed patties, cheddar, pickles, house sauce.', '$16'], ['Fried chicken sandwich', 'Buttermilk brine, slaw, hot honey.', '$16'], ['Market salad', 'Greens, seasonal vegetables, seeds, lemon. V, GF', '$14'], ['Wood-grilled ribeye', '12 oz, herb butter, fries.', '$38']]],
        ['Sweet things', 'fa-solid fa-candy-cane', [['Apple pie', 'Baked each morning. Add a scoop for $3. V', '$9'], ['Chocolate cake', 'One slice, two forks. V', '$10']]],
        ['Drinks', 'fa-solid fa-bowl-rice', [['Drip coffee', 'Free refills until 2 PM.', '$4'], ['Fresh lemonade', 'Plain or mint.', '$5'], ['Iced tea', 'Brewed daily, unsweetened unless you ask.', '$4']]]
      ],
      about: { h1: 'A short menu, <em>cooked</em> properly.', p: 'How the kitchen works, and who it is for.', h: 'Why the menu fits on one page', text: ['Harvest Lane cooks a dozen plates and cooks them every day. It keeps the fridge honest and it means the person at the grill has made your burger a thousand times.', 'Breakfast runs until two because nobody should have to rush a pancake. The patio takes dogs, strollers and large opinions about hot sauce.'], list: ['Bread and pie baked here each morning', 'One menu for the table, one short one for kids', 'Walk-ins welcome; tables held for fifteen minutes'], img: 'us-kitchen', alt: 'Bread and baking on a wooden counter' },
      form: ['Reserve a table', 'What is it for?', ['Table for tonight', 'Table for another day', 'Private event', 'Something else'], 'How many people, which day, and what time?']
    },
    {
      key: 'salon', label: 'Hair salon', name: 'Wren Hair Studio', kind: 'HairSalon', theme: 'theme-plum', icon: 'fa-solid fa-scissors',
      card: 'Full price list, timings and booking requests.', match: 'salon|spa|beauty|hair|makeup|nail|barber|groom|lash|brow|studio',
      place: 'Wicker Park, Chicago', addr: 'North Damen Avenue<br>Chicago, IL', map: 'North Damen Avenue, Wicker Park, Chicago, IL',
      tel: '+17735550118', phone: '(773) 555-0118', mail: 'hello@wrenhair.example', hours: 'Tue–Sat, 10 AM – 7 PM', spec: 'Tue-Sat 10:00-19:00', closed: 'Closed Sunday and Monday',
      travel: 'Two minutes from the Damen Blue Line stop<br>Metered parking out front',
      cta: 'Request an appointment', ctaIcon: 'fa-regular fa-calendar',
      h1: 'Hair that still works<br>on <em>Tuesday</em>.', sub: 'Cuts and color you can style yourself at home. Every service is priced here, with how long it takes.',
      meta: [['Best for', 'Cuts, color, curls'], ['Open', 'Tue–Sat 10–7'], ['First visit', 'Free consultation']],
      hero: '../salon-28', heroAlt: 'Styling chairs in front of round lit mirrors',
      offer: ['What we do', 'Cut, color and <em>care</em>', 'Three things, done without rushing. The full list and prices are one tap away.'],
      features: [
        ['../sm/salon-20', 'Cuts', 'Consultation, wash, cut and a finish you can repeat at home. From $65'],
        ['../sm/salon-33', 'Color', 'Single process, highlights and gloss, matched to your upkeep. From $95'],
        ['../sm/salon-26', 'Treatments', 'Repair and moisture for hair that has been through a lot. From $40']
      ],
      page: { file: 'services.html', nav: 'Services', eyebrow: 'Price list', h1: 'Services &amp; <em>prices</em>', p: 'Starting prices. Long or very thick hair can take more time, and we tell you before we start.', chips: ['<strong>Free</strong> consultation', 'Prices start from <strong>$25</strong>', 'Every service shows its <strong>time</strong>'] },
      style: 'service',
      sections: [
        ['Cuts', 'fa-solid fa-scissors', [['Cut and finish', 'Consultation, wash, cut and blow-dry.', '$85+', '60 min'], ['Short cut', 'Clipper or scissor, with a wash.', '$65+', '45 min'], ['Kids’ cut', 'Twelve and under.', '$35', '30 min'], ['Bang trim', 'Between cuts, dry.', '$25', '15 min']]],
        ['Color', 'fa-solid fa-palette', [['Single process', 'Root to tip or root touch-up.', '$95+', '90 min'], ['Partial highlights', 'Around the face and crown.', '$145+', '2 hr'], ['Full highlights', 'With gloss and blow-dry.', '$195+', '3 hr'], ['Gloss', 'Shine and tone between colors.', '$55', '30 min']]],
        ['Treatments', 'fa-solid fa-leaf', [['Moisture mask', 'Added to any service.', '$40', '20 min'], ['Smoothing treatment', 'Less frizz for up to twelve weeks.', '$250+', '2.5 hr']]]
      ],
      about: { h1: 'A small room with <em>good</em> light.', p: 'Six chairs, no rush, and a price list on the wall.', h: 'You should be able to do it yourself on Wednesday', text: ['A great blow-dry on Saturday is easy. What we care about is the morning after you wash it. We cut and color for the hair you have and the ten minutes you really spend on it.', 'We tell you what a look costs to keep, not just what it costs today.'], list: ['Consultation before every first visit', 'Prices and timings on every service', 'Patch test before color, every time'], img: '../md/salon-18', alt: 'Wash stations beside a brick wall and a window' },
      form: ['Request an appointment', 'What would you like?', ['Cut', 'Color', 'Treatment', 'Not sure yet'], 'Which day suits you, and what are you hoping for?']
    },
    {
      key: 'yoga', label: 'Yoga studio', name: 'Stillwater Yoga', kind: 'ExerciseGym', theme: 'theme-sage', icon: 'fa-solid fa-spa',
      card: 'Class times, passes and a first-class request.', match: 'yoga|fitness|gym|wellness|pilates|meditat|crossfit|dance|martial',
      place: 'Hamilton Park, Jersey City', addr: 'Pavonia Avenue<br>Jersey City, NJ', map: 'Hamilton Park, Jersey City, NJ',
      tel: '+12015550164', phone: '(201) 555-0164', mail: 'hello@stillwater.example', hours: 'Every day, 6 AM – 8 PM', spec: 'Mon-Sun 06:00-20:00', closed: 'Doors open 15 minutes before class',
      travel: 'Ten minutes on foot from the Grove Street PATH<br>Mats and blocks are here to borrow',
      cta: 'Book a first class', ctaIcon: 'fa-solid fa-calendar-check',
      h1: 'An hour that is<br><em>only</em> yours.', sub: 'Small yoga classes before work, after work and on slow Sunday mornings. Beginners are the point, not the exception.',
      meta: [['Best for', 'Beginners & regulars'], ['Classes', '6 AM – 8 PM'], ['First class', '$10']],
      hero: '../yoga-02', heroAlt: 'A yoga class stretching in a bright room with tall windows',
      offer: ['Classes', 'Pick the pace, <em>not</em> the level', 'Every class has an easier way through each pose, and the teacher shows it first.'],
      features: [
        ['../sm/yoga-24', 'Slow flow', 'Long holds and easy breathing. The best place to start. 60 minutes'],
        ['../sm/yoga-09', 'Strength flow', 'Warmer, faster, still friendly. You will feel it tomorrow. 60 minutes'],
        ['../sm/yoga-23', 'Sunday reset', 'Stretching, breath work and twenty quiet minutes. 75 minutes']
      ],
      page: { file: 'classes.html', nav: 'Classes', eyebrow: 'Timetable', h1: 'Classes &amp; <em>passes</em>', p: 'Drop in, or buy a pass that does not expire for six months.', chips: ['First class <strong>$10</strong>', '<strong>12</strong> mats per class', 'Mats are <strong>free</strong> to borrow'] },
      style: 'service',
      sections: [
        ['Weekly classes', 'fa-solid fa-calendar-week', [['Slow flow', 'Mon, Wed and Fri · 6:30 AM and 6 PM', '$22', '60 min'], ['Strength flow', 'Tue and Thu · 6:30 AM and 7 PM', '$22', '60 min'], ['Lunch stretch', 'Mon to Fri · 12:15 PM', '$16', '40 min'], ['Sunday reset', 'Sun · 9 AM', '$26', '75 min']]],
        ['Passes', 'fa-solid fa-ticket', [['First class', 'Any class, once per person.', '$10'], ['Ten-class pass', 'Good for six months. Share it with one person.', '$180'], ['Monthly', 'As many classes as you like. Cancel any month.', '$139']]],
        ['One to one', 'fa-solid fa-user', [['Private session', 'At the studio, around an injury or a goal.', '$95', '60 min']]]
      ],
      about: { h1: 'Twelve mats and a <em>quiet</em> room.', p: 'What to expect if you have never done this before.', h: 'Your first class, step by step', text: ['Come ten minutes early in anything you can bend in. We will show you where to put your shoes, lend you a mat and find you a spot near the back if that is where you want to be.', 'Nobody will correct you by surprise. If you want hands-on help, say so; if you do not, you will not get it.'], list: ['Mats, blocks and straps to borrow', 'Teachers show the easier version first', 'No contract on any pass'], img: '../md/yoga-18', alt: 'Side stretch on a mat outside a glass building' },
      form: ['Book a first class', 'Which class?', ['Slow flow', 'Strength flow', 'Lunch stretch', 'Sunday reset', 'Help me choose'], 'Which day suits you, and is there anything we should know?']
    }
  ]
};

const UAE = {
  code: 'ae', slug: 'uae', lang: 'en-AE', locale: 'en_AE', country: 'United Arab Emirates', cc: 'AE', currency: 'AED', cur: 'AED ', tld: '.ae',
  where: 'the UAE',
  title: 'Websites for UAE Small Businesses, from AED 1,999 | Netloom',
  desc: 'See your new website before you pay a dirham. Netloom builds sites for restaurants, salons and shops in Dubai, Abu Dhabi and Sharjah: from AED 1,999, live in 5–7 days.',
  zero: 'a dirham', starter: 1999, business: 3499, premium: 5999, custom: 14999, care: 199,
  persona: "Layla's Kitchen", personCity: 'Dubai', personName: 'Layla Haddad', personMail: 'layla@yourshop.ae',
  whatsapp: true,
  phoneLabel: 'WhatsApp number', phoneHint: '050 123 4567', phoneErr: 'Add a UAE mobile number, like 050 123 4567.',
  phonePattern: '^(\\+?971[\\s\\-]?|0)?5[024568][\\s\\-]?[0-9]{3}[\\s\\-]?[0-9]{4}$',
  low: 'Under AED 1,500', lowAt: 'AED 1,500',
  budgets: { '10-25': 'AED 1,500 – 3,500', '25-50': 'AED 3,500 – 7,500', '50-150': 'AED 7,500 – 20,000', '150+': 'AED 20,000 +' },
  next: 'Next, we WhatsApp you within one working day to set up the 30-minute call.',
  types: ['Restaurant / Café / Cafeteria', 'Ladies’ salon / Spa', 'Barber / Gents’ salon', 'Gym / Yoga / Fitness', 'Shop / Boutique', 'Trading / Distribution', 'Home and maintenance services', 'Real estate', 'Professional services', 'Online store', 'Other'],
  example: "Layla's Kitchen, Dubai. We want people to see the menu, find us and book on WhatsApp. We have an Instagram page and our own photos.",
  facts: {
    clock: 'India is an hour and a half ahead of you, so our working days overlap almost completely. Write in the morning and there is usually someone at the desk. Calls happen in your office hours.',
    domain: 'A .com runs roughly AED 45–90 a year and a .ae costs more; hosting runs from nothing to about AED 75 a month, because a simple site often runs free.',
    contact: 'WhatsApp and call buttons',
    call: 'On WhatsApp or Google Meet.'
  },
  faqs: [
    ['Are you in the UAE?', 'No. We are a small studio in India, an hour and a half ahead of you, and we work with you on WhatsApp and Google Meet. We do not have an office or a trade licence in the UAE, and we would rather you knew that before the first call.'],
    ['How do I pay?', 'Nothing is due for the first call or for your homepage. If you want us to go ahead, half starts the rest of the build and the other half is due before the site goes live. We invoice in dirhams, and we agree the payment method with you in writing before the first payment.'],
    ['Can the site be in Arabic as well?', 'Our packs are in English. An Arabic version means a right-to-left layout and a proper translation, so it is quoted separately, in writing, before you pay anything.']
  ],
  samples: [
    {
      key: 'restaurant', label: 'Restaurant', name: 'Sumac & Olive', kind: 'Restaurant', theme: 'theme-saffron', icon: 'fa-solid fa-utensils',
      card: 'Menu with prices, hours, map and WhatsApp booking.', match: 'restaurant|cafe|café|kitchen|table|grill|bakery|shawarma|karak|food|sweets|coffee|juice|cafeteria|bistro|manakish',
      place: 'Al Barsha, Dubai', addr: 'Al Barsha 1<br>Dubai', map: 'Al Barsha 1, Dubai',
      tel: '+97140000000', phone: '04 000 0000', wa: '971500000000', mail: 'hello@sumacandolive.example', hours: 'Every day, 8 AM – 11:30 PM', spec: 'Mon-Sun 08:00-23:30', closed: 'Fridays from 1 PM',
      travel: 'Ten minutes on foot from Mall of the Emirates metro<br>Free parking behind the building',
      cta: 'Reserve a table', ctaIcon: 'fa-solid fa-calendar-check',
      h1: 'Breakfast to late,<br>straight off the <em>grill</em>.', sub: 'A neighbourhood grill and bakery. Warm bread in the morning, charcoal in the evening, tea at any hour.',
      meta: [['Best for', 'Families & late dinners'], ['Open', 'Daily 8–11:30'], ['Seating', 'Family section & terrace']],
      hero: 'ae-table', heroAlt: 'Shared plates on a dinner table',
      offer: ['What people order', 'Three things to <em>start</em> with', 'If it is your first time, order these and share.'],
      features: [
        ['ae-grill', 'Charcoal skewers', 'Chicken, lamb or both, with grilled vegetables and bread. AED 48'],
        ['ae-bread', 'Bread from the oven', 'Baked through the day, never held. With zaatar and cheese, AED 18'],
        ['ae-tea', 'Tea, poured properly', 'Mint, black or karak, by the glass or the pot. From AED 6']
      ],
      page: { file: 'menu.html', nav: 'Menu', eyebrow: 'Every day', h1: 'The <em>menu</em>', p: 'Everything is halal. Tell us about allergies and the kitchen will work around them.', chips: ['<strong>V</strong> vegetarian', 'All meat is <strong>halal</strong>', 'Delivery on <strong>WhatsApp</strong>'] },
      style: 'menu',
      sections: [
        ['Breakfast, until noon', 'fa-solid fa-mug-hot', [['Shakshuka', 'Eggs in tomato and pepper, with bread. V', 'AED 32'], ['Zaatar and cheese manakish', 'Straight from the oven. V', 'AED 18'], ['Labneh plate', 'Olives, cucumber, tomato, olive oil. V', 'AED 26'], ['Foul medames', 'Slow-cooked beans, lemon, cumin. V', 'AED 22']]],
        ['To share', 'fa-solid fa-bowl-rice', [['Hummus', 'With warm bread. V', 'AED 22'], ['Fattoush', 'Crisp bread, sumac, pomegranate. V', 'AED 28'], ['Halloumi', 'Off the grill, with mint. V', 'AED 34'], ['Mixed mezze', 'Six small plates for two or three.', 'AED 78']]],
        ['From the grill', 'fa-solid fa-fire', [['Shish tawook', 'Chicken, garlic sauce, fries, bread.', 'AED 48'], ['Lamb kofta', 'Parsley, onion, grilled tomato.', 'AED 54'], ['Mixed grill', 'For two, with rice and salad.', 'AED 125'], ['Grilled prawns', 'Lemon, garlic, chilli.', 'AED 72']]],
        ['Tea and sweets', 'fa-solid fa-candy-cane', [['Mint tea', 'By the glass.', 'AED 8'], ['Karak', 'Strong and sweet.', 'AED 6'], ['Kunafa', 'Baked to order, fifteen minutes. V', 'AED 32']]]
      ],
      about: { h1: 'An oven, a grill and a <em>long</em> table.', p: 'How the kitchen works, and who it is for.', h: 'Bread in the morning, charcoal at night', text: ['The oven is lit before seven and the first bread is out by eight. The charcoal goes on in the afternoon, when the kitchen changes over and the smell does our advertising for us.', 'There is a family section, a terrace for the cooler months, and high chairs you do not have to ask for twice.'], list: ['Bread baked through the day', 'Family section and high chairs', 'Order for collection on WhatsApp'], img: 'ae-room', alt: 'Tables set for the evening' },
      form: ['Reserve a table', 'What is it for?', ['Table for today', 'Table for another day', 'Family gathering', 'Something else'], 'How many people, which day, and what time?']
    },
    {
      key: 'salon', label: 'Ladies’ salon', name: 'Reem Beauty Lounge', kind: 'BeautySalon', theme: 'theme-pearl', icon: 'fa-solid fa-hand-sparkles',
      card: 'Full price list, timings and WhatsApp booking.', match: 'salon|spa|beauty|hair|makeup|nail|lash|brow|lounge|henna|ladies',
      place: 'Al Majaz, Sharjah', addr: 'Al Majaz 2<br>Sharjah', map: 'Al Majaz 2, Sharjah',
      tel: '+97160000000', phone: '06 000 0000', wa: '971500000000', mail: 'hello@reemlounge.example', hours: 'Every day, 10 AM – 10 PM', spec: 'Mon-Sun 10:00-22:00', closed: 'Fridays from 2 PM',
      travel: 'Facing Al Majaz Waterfront<br>Building parking on level one',
      cta: 'Book on WhatsApp', ctaIcon: 'fa-regular fa-calendar',
      h1: 'An hour for<br><em>yourself</em>.', sub: 'A ladies-only salon for hair, nails and henna. Every price is listed, with how long it takes.',
      meta: [['Best for', 'Hair, nails, henna'], ['Open', 'Daily 10–10'], ['Privacy', 'Ladies only']],
      hero: '../salon-31', heroAlt: 'A bright salon with round mirrors and white chairs',
      offer: ['What we do', 'Hair, nails and <em>occasions</em>', 'Walk in for a blow-dry or plan an Eid appointment weeks ahead.'],
      features: [
        ['../sm/salon-24', 'Hair', 'Cut, color, blow-dry and keratin. Blow-dry from AED 80'],
        ['../sm/salon-09', 'Nails', 'Manicure, pedicure, gel and extensions. From AED 60'],
        ['../sm/salon-29', 'Occasions', 'Henna, hair and make-up for weddings and Eid. From AED 150']
      ],
      page: { file: 'services.html', nav: 'Services', eyebrow: 'Price list', h1: 'Services &amp; <em>prices</em>', p: 'Starting prices. Long hair can take more time, and we tell you before we start.', chips: ['<strong>Ladies</strong> only', 'Prices start from <strong>AED 60</strong>', 'Every service shows its <strong>time</strong>'] },
      style: 'service',
      sections: [
        ['Hair', 'fa-solid fa-scissors', [['Blow-dry', 'Wash included.', 'AED 80+', '45 min'], ['Cut and blow-dry', 'With a consultation.', 'AED 150+', '60 min'], ['Root colour', 'Touch-up with gloss.', 'AED 190+', '90 min'], ['Keratin', 'Smooth for up to three months.', 'AED 550+', '3 hr']]],
        ['Nails', 'fa-solid fa-hand-sparkles', [['Manicure', 'Shape, cuticles, polish.', 'AED 60', '40 min'], ['Pedicure', 'With a scrub and massage.', 'AED 80', '50 min'], ['Gel colour', 'Hands. Removal is free next time.', 'AED 110', '60 min']]],
        ['Occasions', 'fa-solid fa-gem', [['Henna', 'Both hands, simple design.', 'AED 150+', '60 min'], ['Party make-up', 'Lashes included.', 'AED 280', '75 min'], ['Bride', 'Trial, hair, make-up and henna.', 'AED 1,800+', 'By plan']]]
      ],
      about: { h1: 'Calm, private and <em>on time</em>.', p: 'What to expect on your first visit.', h: 'The price you read is the price you pay', text: ['We list every service with a starting price and a time, so you can plan the school run around it. If your hair needs longer, you hear it before we begin.', 'The door is closed to the street and the whole team is women.'], list: ['Ladies-only team and entrance', 'Prices and timings on every service', 'Book, change or cancel on WhatsApp'], img: '../md/salon-32', alt: 'Shelves of hair products beside a wash station' },
      form: ['Ask for an appointment', 'What would you like?', ['Hair', 'Nails', 'Henna', 'Wedding or Eid', 'Not sure yet'], 'Which day suits you, and what are you hoping for?']
    },
    {
      key: 'barber', label: 'Barbershop', name: 'Harbour Gents Salon', kind: 'HealthAndBeautyBusiness', theme: 'theme-cocoa', icon: 'fa-solid fa-scissors',
      card: 'Prices, opening hours and WhatsApp booking.', match: 'barber|gents|groom|shave|men',
      place: 'Al Nahda, Dubai', addr: 'Al Nahda 2<br>Dubai', map: 'Al Nahda 2, Dubai',
      tel: '+97140000000', phone: '04 000 0000', wa: '971500000000', mail: 'hello@harbourgents.example', hours: 'Every day, 9 AM – 11 PM', spec: 'Mon-Sun 09:00-23:00', closed: 'Fridays from 2 PM',
      travel: 'Five minutes on foot from Stadium metro<br>Paid parking on the street',
      cta: 'Book a chair', ctaIcon: 'fa-regular fa-calendar',
      h1: 'A sharp cut,<br><em>no</em> waiting.', sub: 'Haircuts, hot-towel shaves and beard work. Send a WhatsApp and your chair is held for ten minutes.',
      meta: [['Best for', 'Cuts, beards, shaves'], ['Open', 'Daily 9–11'], ['Haircut', 'AED 45']],
      hero: '../salon-17', heroAlt: 'Barber chairs and lit mirrors in a wood-panelled shop',
      offer: ['What we do', 'Three chairs, <em>one</em> standard', 'Come in for ten minutes or stay for the full hour.'],
      features: [
        ['../sm/salon-01', 'Haircut', 'Scissor or clipper, washed and finished. AED 45'],
        ['../sm/salon-26', 'Beard and shave', 'Hot towel, straight razor, balm. From AED 30'],
        ['../sm/salon-23', 'The full hour', 'Cut, shave, face mask and head massage. AED 120']
      ],
      page: { file: 'services.html', nav: 'Prices', eyebrow: 'Price list', h1: 'The <em>price</em> list', p: 'The same price every day of the week, Eid included.', chips: ['Haircut <strong>AED 45</strong>', 'Boys under 12 <strong>AED 30</strong>', 'Chair held for <strong>10 minutes</strong>'] },
      style: 'service',
      sections: [
        ['Hair', 'fa-solid fa-scissors', [['Haircut', 'Scissor or clipper, wash and finish.', 'AED 45', '30 min'], ['Boys’ cut', 'Under twelve.', 'AED 30', '20 min'], ['Hair colour', 'Grey coverage, patch test first.', 'AED 70', '45 min']]],
        ['Beard and face', 'fa-solid fa-user', [['Beard trim', 'Shape, line and oil.', 'AED 30', '20 min'], ['Hot-towel shave', 'Straight razor and balm.', 'AED 40', '30 min'], ['Face mask', 'Clay or charcoal.', 'AED 50', '30 min']]],
        ['Together', 'fa-solid fa-star', [['Cut and beard', 'The usual.', 'AED 65', '45 min'], ['The full hour', 'Cut, shave, mask, head massage.', 'AED 120', '60 min']]]
      ],
      about: { h1: 'Good chairs, <em>steady</em> hands.', p: 'How the shop runs.', h: 'You should not lose an evening to a haircut', text: ['Send a message, get a time, sit down. If we are running late you hear it before you leave home.', 'One price list for everyone, on the wall and on this page, and it does not move before Eid.'], list: ['Fresh blade and clean towel, every chair', 'Same prices all week', 'Booking and changes on WhatsApp'], img: '../md/salon-21', alt: 'A dark wall, a gold star and a lit mirror' },
      form: ['Book a chair', 'What would you like?', ['Haircut', 'Beard or shave', 'The full hour', 'Boys’ cut'], 'Which day, and roughly what time?']
    }
  ]
};

module.exports = { REGIONS: [US, UAE] };

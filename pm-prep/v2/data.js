/* PM Reps content. Frameworks and cues come from the trainer brief and the PM interview cue sheets.
   Case briefs in the Decision Arena and Boss Battle are practice scenarios; their figures are case data, not facts about real companies. */
window.PM = {
  maps: {
    design: {
      name: "Product design",
      arc: ["Understand", "Solve", "Validate"],
      phase: [0, 0, 0, 1, 1, 2],
      stages: [
        { t: "Clarify objective", q: "Why are we building this?" },
        { t: "User segmentation", q: "Who are we solving for?" },
        { t: "Pain points", q: "Journey, needs, prioritisation" },
        { t: "Solutions", q: "Diverge, compare, prioritise" },
        { t: "MVP & experience", q: "Scope and user flow" },
        { t: "Success metrics", q: "Primary, secondary, guardrails" }
      ]
    },
    strategy: {
      name: "Product strategy",
      arc: ["Understand", "Choose", "Execute"],
      phase: [0, 0, 1, 1, 2, 2],
      stages: [
        { t: "Clarify objective", q: "Goal, timeline, constraints" },
        { t: "Assess landscape", q: "Market, competition, capabilities" },
        { t: "Identify opportunities", q: "Segments, levers, economics" },
        { t: "Strategic choices", q: "Impact, feasibility, trade-offs" },
        { t: "Execution roadmap", q: "Sequencing and resources" },
        { t: "Success metrics", q: "Targets, risks, guardrails" }
      ]
    }
  },

  levels: [
    { n: 1, key: "shuffle", name: "Framework shuffle", does: "Put the six stages in order without hints.", secs: 30, time: "30 seconds", xp: 10, pri: "Medium", skill: "Automatic recall", pass: "A map in order inside 30 seconds, one slip at most" },
    { n: 2, key: "flash", name: "Flashcard recall", does: "See a stage, say its questions and sub-frameworks aloud, then check.", secs: 60, time: "60 seconds a card", xp: 20, pri: "Medium", skill: "Knowledge retention", pass: "8 of 10 cards remembered" },
    { n: 3, key: "missing", name: "Find the missing step", does: "Read a candidate’s answer and name the stage they skipped.", secs: 60, time: "60 seconds an answer", xp: 20, pri: "High", skill: "Answer completeness", pass: "3 of 4 answers caught" },
    { n: 4, key: "segment", name: "Segmentation sprint", does: "Three ways to split the users in a case, pick the one that changes what you build, defend it.", secs: 90, time: "90 seconds", xp: 30, pri: "Very high", skill: "Relevant segmentation", pass: "2 of 3 rubric checks, or 4 of 5 quick picks" },
    { n: 5, key: "select", name: "Framework selector", does: "Pick the framework a situation calls for: Ansoff, flywheel, revenue tree, JTBD and more.", secs: 60, time: "60 seconds a situation", xp: 30, pri: "High", skill: "Contextual application", pass: "4 of 5 situations" },
    { n: 6, key: "arena", name: "Decision arena", does: "Competing bets, thin data, limited people. Choose one and defend the trade-off.", secs: 120, time: "2 minutes", xp: 40, pri: "Very high", skill: "Decisiveness and trade-offs", pass: "3 of 4 rubric checks" },
    { n: 7, key: "rapid", name: "Rapid answer", does: "Answer a random case aloud and cover the whole structure in two minutes.", secs: 120, time: "2 minutes", xp: 50, pri: "Very high", skill: "Structured communication", pass: "5 of 6 stages and 4 of 5 closing checks" },
    { n: 8, key: "boss", name: "Boss battle", does: "A full interview with interruptions, changing constraints and pushback.", secs: 1500, time: "20 to 30 minutes", xp: 200, pri: "Capstone", skill: "Everything under pressure", pass: "Every interviewer turn answered and a 30-second close" }
  ],

  unlock: { shuffle: [], flash: [], missing: [], segment: ["shuffle", "missing"], select: ["shuffle", "missing"], arena: [["segment", "select"]], rapid: [["segment", "select"]], boss: ["arena", "rapid"] },

  ranks: [
    { name: "Framework rookie", from: 0, aim: "Recall the framework without hints" },
    { name: "Structured thinker", from: 100, aim: "Recall cues and identify missing stages" },
    { name: "Problem solver", from: 300, aim: "Segment users and select frameworks" },
    { name: "Strategist", from: 600, aim: "Quantify, prioritise and defend decisions" },
    { name: "Interview master", from: 1000, aim: "Complete full cases under pressure" }
  ],

  routine: [
    { key: "recall", name: "Framework recall", min: 2, level: "shuffle" },
    { key: "cards", name: "Flashcards", min: 3, level: "flash" },
    { key: "seg", name: "Segmentation and framework selection", min: 5, level: "segment" },
    { key: "verbal", name: "Verbal case challenge", min: 7, level: "rapid" },
    { key: "review", name: "Review mistakes", min: 3, level: "review" }
  ],

  cards: [
    { id: "c-d1", map: "design", stage: 0, q: "What do you lock before you design anything?", a: ["Restate the prompt in your own words", "Product, user, platform, geography", "The company goal it serves: growth, engagement, retention, money, cost or trust", "Constraints and timeline", "Say your scope aloud and get a nod; three or four questions, never ten"] },
    { id: "c-d2", map: "design", stage: 1, q: "What dimensions can you use to segment users?", a: ["Behaviour: new, casual, power, churned, dormant", "Journey stage: aware, signed up, first value, habit", "Role in the market: supply or demand, buyer or user", "Context: device, bandwidth, geography, language, city tier", "Need or job to be done: functional, emotional, social", "Value: lifetime value, frequency, cost to serve"] },
    { id: "c-d3", map: "design", stage: 1, q: "How do you pick one segment and sound decisive?", a: ["Size of the group", "Severity of the pain", "Addressability: can we reach and serve them", "Fit with the goal and the business impact", "Say the criterion aloud, then name who you are not solving for"] },
    { id: "c-d4", map: "design", stage: 2, q: "How do you find pain points with a method, not luck?", a: ["Walk the journey: discover, decide, set up, first use, repeat use, problem, leave", "At each stage ask the five frictions: time, effort, money, trust, access", "Phrase pains as needs, never as features", "The grid alone gives fifteen real pains"] },
    { id: "c-d5", map: "design", stage: 2, q: "How do you rank the pains you found?", a: ["Frequency × severity × strategic fit", "Keep the top two", "Find the root pain, not a symptom of it"] },
    { id: "c-d6", map: "design", stage: 3, q: "How do you force variety into your ideas?", a: ["Remove a step, automate a step, default a choice", "Reveal information earlier, or delay a decision", "Shift work to the other side of the market, or to AI", "Change the input: voice, camera, scan, one tap, vernacular", "Add a trust layer: reviews, guarantees, undo", "One moonshot: what if it were free, instant or invisible?"] },
    { id: "c-d7", map: "design", stage: 3, q: "How do you compare ideas and pick one?", a: ["Impact against effort, said aloud", "User value against business value", "Confidence and risk", "RICE for a backlog, Kano for table stakes against delight", "Pick one and say why; a 2×2 is drawn to be decided, not admired"] },
    { id: "c-d8", map: "design", stage: 4, q: "What makes a good MVP answer?", a: ["The smallest thing that tests the riskiest assumption", "What is in and what is out of phase 1", "The core flow in three to five steps", "A phased rollout and how you learn fast", "The unhappy paths: errors, empty states, offline"] },
    { id: "c-d9", map: "design", stage: 5, q: "What belongs in a success-metric answer?", a: ["One primary metric where user value and business value overlap", "Prefer a rate over a count", "Secondary metrics: adoption, engagement, business impact", "A guardrail or counter-metric someone could game against", "Baseline, target, time frame and how you would test it"] },
    { id: "c-d10", map: "design", stage: 5, q: "Name the three tiers of a feature-launch metric.", a: ["Adoption: share of eligible users who try it once", "Engagement or value: repeat use, task success, time saved", "Business impact: effect on the north star or the cost line", "Plus one guardrail and one qualitative signal"] },
    { id: "c-s1", map: "strategy", stage: 0, q: "What do you pin down first in a strategy case?", a: ["The goal: growth, defence, margin, ecosystem, regulation", "The timeline", "Constraints: budget, people, regulation", "What success means to the company, and why it cares now"] },
    { id: "c-s2", map: "strategy", stage: 1, q: "What do you scan when you assess the landscape?", a: ["Market: size, growth, structure, who wins today", "Competition: direct, indirect, substitutes", "Our capabilities and right to win: distribution, data, brand, supply, cost, switching costs", "Why now: technology, regulation, behaviour shift"] },
    { id: "c-s3", map: "strategy", stage: 1, q: "Which tools scan a landscape fast?", a: ["3C or 4C: company, customer, competition, context", "Porter’s five forces for attractiveness and margin pressure", "The moat test: scale, network, brand, switching, cost", "Jobs to be done to redraw the competitive set"] },
    { id: "c-s4", map: "strategy", stage: 2, q: "Where do strategic opportunities come from?", a: ["Underserved segments", "Growth levers: new users, frequency, more per user, less leakage, supply", "Economics: revenue tree, unit economics", "Ansoff: penetration, market development, product development, diversification"] },
    { id: "c-s5", map: "strategy", stage: 2, q: "Write the revenue tree for a marketplace.", a: ["Revenue = buyers × orders per buyer × order value × take rate", "Ask which factor has the biggest gap to benchmark", "Pick that lever, not the most exciting one"] },
    { id: "c-s6", map: "strategy", stage: 3, q: "How do you decide between strategic options?", a: ["Always three options, and say the do-nothing option", "Criteria first: fit, size of prize, time to value, cost and risk, defensibility", "Score them aloud", "Name what you give up"] },
    { id: "c-s7", map: "strategy", stage: 3, q: "A competitor launched something. What are the four moves?", a: ["Ignore: not our segment, say why", "Match: table stakes, cheapest path", "Differentiate: reframe on an axis we own", "Undercut or bundle: use distribution or cost", "Ask first: is it a feature, a product or a business-model attack?"] },
    { id: "c-s8", map: "strategy", stage: 4, q: "How do you sequence an execution roadmap?", a: ["Wedge, then expand, then monetise", "Name the first 90 days", "People, dependencies and capacity", "Now, next, later", "Kill criteria: what would make you stop"] },
    { id: "c-s9", map: "strategy", stage: 5, q: "How do you close a strategy answer?", a: ["A target with a baseline and a date", "Leading indicators you would watch weekly", "Two risks with mitigations", "Guardrails", "The thing that would change your mind"] },
    { id: "c-u1", map: "both", stage: -1, q: "Say the always-true closing checklist.", a: ["One clear recommendation", "Success metric and counter-metric", "MVP or phase 1 named", "Riskiest assumption and how to test it", "What you would do with ten times the resources", "A 30-second recap"] },
    { id: "c-u2", map: "both", stage: -1, q: "Which behaviours fail an interview instantly?", a: ["A feature in the first 60 seconds", "Ten clarifying questions: interrogation, not framing", "Fifteen shallow ideas with no prioritisation", "No metric, or one that can’t move", "Never committing to a recommendation", "Ignoring the interviewer’s hint", "Silence past ten seconds without narrating"] },
    { id: "c-u3", map: "both", stage: -1, q: "What shape does a north star metric take?", a: ["[number] of [segment] doing [valuable action] per [period]", "North star = breadth × depth × frequency × efficiency", "Never revenue for a feature team", "Always name the counter-metric"] },
    { id: "c-u4", map: "both", stage: -1, q: "A metric dropped. What do you rule out first?", a: ["Measurement: logging, pipeline, definition change", "Seasonality and calendar", "A one-off event: outage, release, campaign ending", "Then segment: time, platform, geography, cohort, funnel step, supply or demand, channel"] },
    { id: "c-u5", map: "both", stage: -1, q: "How do you say no to a stakeholder?", a: ["Acknowledge the real need", "Show the trade-off in the open", "Offer a smaller path: a workaround, a pilot", "Give a date to revisit", "Never a bare no, never a silent yes"] },
    { id: "c-u6", map: "both", stage: -1, q: "Give three lines that buy you time and sound senior.", a: ["“Let me make sure I’m solving the right problem.”", "“Here’s how I’ll structure this; tell me if you’d rather I go deeper somewhere.”", "“Let me take 30 seconds to organise my thoughts.”", "“Of these three, I’d pick the second, because…”", "“The thing that would change my mind is…”"] }
  ],

  /* open-answer segmentation briefs: each one says who, what is wrong, and the goal */
  segOpen: [
    { id: "so1", title: "Improve the buyer experience on a second-hand furniture marketplace.", brief: "The marketplace runs in two cities. In one, buyers search a lot but few listings exist, so many searches find nothing. In the other, listings are plentiful but buyers rarely complete a purchase.", goal: "Raise the share of buyer visits that end in a purchase this quarter.", hint: "The two cities fail for different reasons. Split buyers by what they came to do, not by who they are.", model: { dims: ["Purchase urgency: need it this week, furnishing over months, browsing for ideas", "Item specificity: a named item, a category, or open to anything", "Logistics: can collect it themselves, or need delivery"], pick: 0, why: "Urgency changes what we build in each city. Urgent buyers in the thin city need saved-search alerts and listings from nearby areas; browsers in the well-stocked city need curation and price confidence. Same goal, two different fixes." } },
    { id: "so2", title: "Design a lift for people with visual impairments.", brief: "You’re the PM at a lift manufacturer. Building owners want lifts that blind and low-vision riders can use without help.", goal: "Riders reach the right floor on their own, without asking anyone.", hint: "Ask what changes how someone finds a button and knows which floor they’re on.", model: { dims: ["Degree of vision: no light perception, low vision, colour blindness", "Familiarity: daily rider in their own building, or first-time visitor", "Assistance: alone, with a cane, with a guide dog or companion"], pick: 0, why: "Vision level decides the interface itself: audio announcements and tactile buttons for blind riders, large high-contrast displays for low vision. Familiarity and assistance refine the design later." } },
    { id: "so3", title: "Design a meal-planning app that cuts weekday dinner effort.", brief: "Working households say deciding what to cook and shopping for it eats their evenings. The app is new and has no users yet.", goal: "Users cook at home on more weeknights.", hint: "Split by what makes dinner hard for them tonight, not by income or age.", model: { dims: ["Time on weeknights: under 20 minutes, about an hour, cooks ahead at weekends", "Household: cooking for one, a couple, a family with children", "Dietary needs: no restrictions, one restricted eater, a fully restricted household"], pick: 0, why: "Time decides what the app plans: quick recipes, normal cooking, or a weekend batch plan with one shopping list. It changes the core product, and it’s the pain users named." } },
    { id: "so4", title: "Improve retention for a food delivery app.", brief: "Many users order once or twice, then drift away. Leadership wants more people still ordering after 90 days.", goal: "Users still ordering 90 days after their first order.", hint: "Behaviour beats demographics here. When, and why, do people order?", model: { dims: ["Ordering occasion: weekday lunch routine, weekend treat, late night", "First-month frequency: weekly, a few times, once", "Price sensitivity: orders only with coupons, mixes, pays full price"], pick: 0, why: "Occasion tells you which habit to build: a lunch regular needs one-tap reorder and speed, a weekend user needs discovery and a reason to come back. Frequency then measures whether it worked." } },
    { id: "so5", title: "Design a support experience for merchants on a payments platform.", brief: "Shop owners contact support about failed payments, delayed settlements and faulty card machines. Some issues stop them taking money right now; others can wait.", goal: "Resolve merchant issues faster without growing the support team.", hint: "Think about what decides between self-service and a human.", model: { dims: ["Urgency: can’t take payments now, money delayed, general question", "Issue complexity: one-step fix, needs investigation, needs a field visit", "Merchant scale: single shop, small chain, large business"], pick: 0, why: "Urgency decides the route. A merchant who can’t take payments needs an instant fix or a human now; a settlement question can go to self-service with live status. It changes the flow more than merchant size does." } },
    { id: "so6", title: "Improve practice recommendations in a language-learning app.", brief: "Learners say daily practice feels either too easy or too hard, and many stop within a month.", goal: "Learners still practising after 30 days.", hint: "Which split would change what you show them tomorrow?", model: { dims: ["Proficiency: beginner, intermediate, advanced", "Motivation: travelling soon, exam or job, hobby", "Time per day: five minutes, fifteen, half an hour or more"], pick: 0, why: "Proficiency changes the content of every session, which is exactly the too easy or too hard complaint. Motivation and time then tune the plan around it." } },
    { id: "so7", title: "Improve airport navigation for travellers.", brief: "A large airport’s app gets complaints from travellers who get lost between check-in, security and the gate.", goal: "Fewer travellers miss boarding or ask staff for directions.", hint: "Who feels lost, and why? Experience matters more than demographics.", model: { dims: ["Familiarity: first-time flyer, occasional, frequent at this airport", "Time pressure: tight connection, normal, long wait", "Mobility: travels light, heavy luggage or children, needs assistance"], pick: 0, why: "Unfamiliar travellers carry most of the anxiety and the wrong turns, so they need step-by-step guidance; frequent flyers only want gate changes. It changes the core experience." } },
    { id: "so8", title: "Design a personal finance app that helps people build savings.", brief: "Salaried users want to save, but the money is gone by the end of the month. The bank wants more customers with a growing savings balance.", goal: "Customers whose savings balance grows three months in a row.", hint: "What is the money for? That changes the plan.", model: { dims: ["Savings purpose: emergency fund, a planned purchase, long-term goals", "Income pattern: fixed monthly salary, variable or gig income", "Spending style: overspends early in the month, steady, irregular big spends"], pick: 0, why: "Purpose sets the time horizon and how locked away the money should be: an emergency fund stays easy to reach, a planned purchase gets a target date, long-term goals suit automatic transfers. Each is a different product flow." } },
    { id: "so9", title: "Improve hotel search in a travel booking app.", brief: "Users scroll through many results and leave without booking. Search filters exist, but few people use them.", goal: "More searches that end in a booking.", hint: "Why is this person travelling? That decides what they filter on.", model: { dims: ["Trip purpose: business, family holiday, budget backpacking", "Booking lead time: months ahead, a week ahead, tonight", "Group: solo, couple, family with children"], pick: 0, why: "Purpose decides what matters first: a business traveller wants location and Wi-Fi, a family wants room layout, a backpacker wants price. That reshapes the default filters and the ranking." } },
    { id: "so10", title: "Design group trip planning in a travel app.", brief: "Friends plan trips in chat groups, then one person books everything and chases the others for money.", goal: "More group trips planned and booked inside the app.", hint: "In a group, people play different roles. Who does what?", model: { dims: ["Role: organiser, active contributor, passive traveller", "Group type: friends, family, work offsite", "Budget alignment: similar budgets, mixed budgets"], pick: 0, why: "Roles decide the flow and the permissions: organisers need booking and payment splitting, contributors need voting, passive travellers only need the plan. Build for the organiser first; they carry the pain." } },
    { id: "so11", title: "Increase use of advanced features in a spreadsheet app.", brief: "Most users only type data and use simple sums. Advanced features like pivot tables and automation go unused.", goal: "More users using at least one advanced feature each week.", hint: "Where is each person on their skill journey?", model: { dims: ["Skill level: data entry only, uses formulas, builds automations", "Job: tracking lists, analysing data, reporting to others", "Team context: works alone, shares files, maintains files others rely on"], pick: 0, why: "Current skill sets the next step: a data-entry user needs formulas first, a formula user is ready for pivot tables. Teaching the next feature, not all of them, is what changes the product." } },
    { id: "so12", title: "Improve appointment booking for a chain of clinics.", brief: "Patients, family members and clinic staff all book appointments. Double bookings and no-shows are common.", goal: "Fewer no-shows and double bookings.", hint: "Several people touch one appointment. What are their roles?", model: { dims: ["Role: patient, caregiver booking for someone else, clinic scheduler", "Visit type: routine check-up, follow-up, urgent", "Reminder reach: app user, SMS only, needs a phone call"], pick: 0, why: "Roles decide who can book, change and get reminders. A caregiver booking for a parent has to manage someone else’s appointment, which is where many double bookings start." } }
  ],
  missing: [
    { id: "m1", map: "design", case: "Design a mobile app for elderly people to manage their medication.", lines: [
      "Before designing, I’d confirm the goal: fewer missed doses for people managing several medicines at home.",
      "I’d split users by independence: living alone and self-managing, supported by a family carer, or in assisted living. I’ll focus on people living alone with three or more daily medicines.",
      "Walking their day, the pains are forgetting a dose, not knowing whether they already took it, and confusing similar pills. Fear of double-dosing is the most severe.",
      "Ideas: a pill box that logs openings, voice reminders on a smart speaker, a photo log, and a carer alert when a dose is missed. The carer alert wins on impact for effort.",
      "MVP: a scheduled voice reminder, a one-tap ‘taken’ confirmation, and an alert to one carer after 30 minutes. No pill recognition in phase 1.",
      "Primary metric: share of scheduled doses confirmed on time. Guardrail: carers muting alerts."] },
    { id: "m2", map: "design", case: "Improve the returns experience in an ecommerce app.", lines: [
      "The goal is repeat purchase: a smooth return makes people buy again, so I’d optimise for return completion without raising abuse.",
      "Returners differ by reason: fit and size, damaged items, and changed minds. Fit returns are the largest and most fixable, so I’ll start there.",
      "The pains: not knowing if an item is eligible, booking a pickup, and waiting on the refund. The refund wait drives most support calls.",
      "Options: instant refund for trusted buyers, exchange-first flows, QR drop-off points, and size advice before purchase. Instant refund for trusted buyers ranks first.",
      "Phase 1: instant refund at pickup for buyers with a clean return history, plus a status page. Exchanges come later.",
      "Success: eligible returns completed within the promised time, divided by returns started. Guardrails: abuse rate and cost per return."] },
    { id: "m3", map: "design", case: "Design a feature to help first-time travellers get through an airport.", lines: [
      "I’d anchor on reducing missed flights and anxiety for people flying for the first time, since that drives poor reviews for the airline.",
      "First-time flyers split into domestic tourists, students going abroad, and elderly travellers flying alone. I’ll pick students going abroad: high stakes, digitally fluent, easy to reach.",
      "Their pains run along the journey: what to carry, check-in rules, finding the right gate, and immigration forms. Immigration paperwork is the scariest step.",
      "Ideas: a step-by-step airport checklist, live gate directions, a pre-filled immigration form, and a ‘call a buddy’ desk. I’d build the pre-filled forms and the checklist first.",
      "MVP: a checklist that unlocks step by step from the booking, with one pre-filled form for the top three destinations.",
      "Metric: share of first-time flyers who board without contacting support. Guardrail: time spent in the app."] },
    { id: "m4", map: "design", case: "Improve adoption of voice notes in a ride-hailing chat.", lines: [
      "Voice notes exist to cut typing while driving and bridge languages, so the goal is safer, faster pickup coordination.",
      "Senders split into drivers, riders, and couriers. Drivers who don’t share the rider’s language feel this most.",
      "The pains: not knowing the feature exists, worry about being heard in the car, and riders unable to play audio on the go.",
      "Ideas: a hint the first time a driver types while moving, auto-transcripts for listeners, one-tap quick replies, and auto-translation of transcripts.",
      "Phase 1: transcripts shown under every voice note, plus a one-time hint for drivers in motion. Translation waits for phase 2.",
      "Metric: share of pickups coordinated by voice note among drivers who chat while moving. Guardrail: cancellations after a voice note."] },
    { id: "m5", map: "design", case: "Design a product that helps parents manage their children’s screen time.", lines: [
      "The aim is healthier habits without family fights, which keeps parents subscribed.",
      "Parents of children aged 6 to 9 get their first device questions; parents of teens fight about autonomy. I’ll focus on the 6 to 9 group, where habits form.",
      "Their pains: no idea what the child actually watches, arguments when time runs out, and rules that differ across devices.",
      "Ideas: shared weekly plans the child helps write, a wind-down warning before time ends, one dashboard across devices, and earned bonus minutes.",
      "MVP: a five-minute wind-down warning and a weekly plan the parent and child set together on one device. Cross-device sync comes later.",
      "Metric: share of families meeting their own weekly plan for four weeks in a row. Guardrail: parents switching controls off."] },
    { id: "m6", map: "strategy", case: "Should a food delivery app enter grocery delivery?", lines: [
      "First, the goal: grow order frequency in our existing cities within 18 months, with no extra marketing budget.",
      "Grocery is a large, growing market, but quick-commerce players already own dark stores. Our edge is a rider fleet and a daily habit in the app.",
      "The openings: lunch-hour riders sitting idle, users who already order dinner four times a week, and higher basket value on top-up shopping.",
      "Options: partner with local supermarkets, build dark stores, or do nothing. Partnering wins on time to value and risk.",
      "Start with partner stores in two dense cities for 90 days, then add dark stores only where order density holds.",
      "Target: grocery orders per monthly user, with delivery time and margin per order as guardrails."] },
    { id: "m7", map: "strategy", case: "A payments app’s merchant growth has stalled. What’s your strategy?", lines: [
      "I’d confirm the goal is active merchants, not sign-ups, over the next year, with a fixed sales team.",
      "Small shops are saturated in big cities; the gaps are tier-2 towns and service businesses like clinics and tutors.",
      "Service businesses collect payments on credit and chase dues; that is a lever no competitor serves well.",
      "Three options: deeper discounts in saturated cities, a field push into tier-2 towns, or invoicing and reminders for service businesses. I’d pick invoicing: it adds a reason to stay.",
      "Phase 1 is invoicing for clinics in three cities, sold through existing merchants who refer peers.",
      "Merchants active monthly, with churn and support tickets per merchant as guardrails."] },
    { id: "m8", map: "strategy", case: "A competitor launched free same-day delivery. How should we respond?", lines: [
      "First I’d clarify what we protect: repeat buyers in our top cities this quarter, without burning margin.",
      "The competitor is better funded; free delivery attacks our business model, not just a feature. Our edge is assortment and loyalty data.",
      "The buyers at risk are frequent shoppers in the two cities where it launched; they bring most of our repeat orders.",
      "Options: match free delivery for everyone, offer it only to loyalty members, or ignore it and win on selection. Members-only free delivery protects our best buyers at a fraction of the cost.",
      "Roll out members-only free delivery in those two cities for eight weeks, then decide on a wider launch.",
      "Watch repeat rate among members against non-members; guardrail: delivery cost per order, with a stop if margin falls below breakeven."] },
    { id: "m9", map: "strategy", case: "Grow a language-learning app’s revenue threefold in three years.", lines: [
      "The goal is revenue, three times in three years, keeping the free tier healthy.",
      "The market: free apps own beginners; paid tutoring owns serious learners. We sit between them with strong daily habits.",
      "Revenue = learners × paid conversion × price × retention. Paid conversion is our biggest gap against benchmarks.",
      "Options: raise prices, add a career-English tier, or sell to employers. The career tier fits our users and needs no new channel.",
      "Year 1: launch the career tier in two markets; year 2: add employer bundles; year 3: expand regions.",
      "Paid conversion and paid retention at month 6, with daily active learners on the free tier as the guardrail."] }
  ],

  select: [
    { id: "s1", case: "Plenty of people sign up, but few reach the moment where the product clicks.", q: "Which framework finds where they fall away?", o: ["Activation funnel (AARRR)", "Ansoff matrix", "Porter’s five forces", "Build, buy or partner"], a: 0, why: "A funnel shows step-by-step conversion to first value; segment it by cohort and channel to find the leak." },
    { id: "s2", case: "You must rank twelve backlog items for next quarter with rough estimates.", q: "Which tool fits?", o: ["Jobs to be done", "RICE scoring", "Flywheel", "TAM, SAM, SOM"], a: 1, why: "RICE compares a backlog on reach, impact, confidence and effort; say the reasoning aloud, the precision is fake." },
    { id: "s3", case: "A new banking app must decide which features are table stakes and which will delight.", q: "Which framework separates them?", o: ["Kano model", "HEART", "Cohort analysis", "Five whys"], a: 0, why: "Kano sorts basics, performance features and delighters: ship the basics first." },
    { id: "s4", case: "You redesigned an inbox and want to judge the experience, not just usage.", q: "Which framework structures the measurement?", o: ["Revenue driver tree", "HEART with goals, signals, metrics", "MoSCoW", "Ansoff matrix"], a: 1, why: "HEART covers happiness, engagement, adoption, retention and task success, each mapped goal to signal to metric." },
    { id: "s5", case: "You need to understand why people pay for a meal kit instead of cooking from scratch or ordering in.", q: "Which lens redraws the competitive set?", o: ["Porter’s five forces", "Jobs to be done", "RICE", "MoSCoW"], a: 1, why: "Jobs to be done asks what the customer hires the product for, so the real competitor may be takeaway, not another meal kit." },
    { id: "s6", case: "New drivers drop out somewhere between sign-up and their first trip.", q: "Which tool shows where and why?", o: ["User journey map with the five frictions", "Blue ocean value curve", "BCG matrix", "Ansoff matrix"], a: 0, why: "Walk the onboarding journey stage by stage and test time, effort, money, trust and access at each step." },
    { id: "s7", case: "Should a fintech build its own identity-verification system or use a vendor?", q: "Which frame decides it?", o: ["Build, buy or partner", "HEART", "Kano", "AARRR"], a: 0, why: "Weigh the capability gap, speed against control, cost and whether verification is a core advantage." },
    { id: "s8", case: "Leadership asks whether airport catering is an attractive market to enter.", q: "Which framework judges attractiveness?", o: ["Porter’s five forces", "HEART", "Opportunity solution tree", "RICE"], a: 0, why: "Five forces checks buyer and supplier power, substitutes, new entrants and rivalry: is it a good business at all?" },
    { id: "s9", case: "The team keeps debating solutions without agreeing what outcome they serve.", q: "Which tool aligns discovery?", o: ["Opportunity solution tree", "Porter’s five forces", "TAM, SAM, SOM", "Unit economics"], a: 0, why: "Start from one outcome, branch into opportunities, then solutions and experiments under each." },
    { id: "s10", case: "A rival just launched your core feature for free.", q: "What structures your response?", o: ["The four competitive moves: ignore, match, differentiate, undercut", "HEART", "Kano", "Customer journey map"], a: 0, why: "Decide whether it is a feature, product or business-model attack and respond at the same altitude." },
    { id: "s11", case: "Revenue is flat while usage keeps rising.", q: "Where do you start?", o: ["Decompose revenue into its drivers", "Run a brand survey", "Draw a 2×2 of ideas", "SWOT"], a: 0, why: "Revenue = users × transactions per user × order value × take rate; find the factor that moved against usage." },
    { id: "s12", case: "You must set next quarter’s goals for a support team.", q: "Which format fits?", o: ["OKRs with baseline, target and health metrics", "Five forces", "Kano", "Ansoff"], a: 0, why: "One qualitative objective, measurable key results from a baseline, and health metrics that must not regress." },
    { id: "s13", case: "Size the market for EV chargers in apartment complexes in one city.", q: "Which approach do you say first?", o: ["Bottom-up sizing with a top-down sanity check", "HEART", "RICE", "Opportunity solution tree"], a: 0, why: "Define the unit, write the equation, plug in round anchors, then check against another method." },
    { id: "s14", case: "Daily active users dropped 8% this week.", q: "What is your first move?", o: ["Clarify the metric and rule out measurement and seasonality", "Brainstorm features to win users back", "Survey churned users", "Cut prices"], a: 0, why: "Most drops are logging, calendar or one-off events. Rule those out, then segment until the drop concentrates." },
    { id: "s15", case: "A launch date is fixed and the scope will not fit.", q: "Which tool cuts scope?", o: ["MoSCoW", "Five forces", "TAM", "Flywheel"], a: 0, why: "Must, should, could, won’t: agree on the musts and say aloud what you are not doing." },
    { id: "s16", case: "A two-sided rental marketplace wants every new host to bring in more guests, and vice versa.", q: "Which framework makes the loop explicit?", o: ["Marketplace flywheel", "MoSCoW", "HEART", "Five whys"], a: 0, why: "A flywheel links supply, selection, demand and host earnings, and shows where to invest to spin it faster." }
  ],

  arena: [
    { id: "a1", title: "Messaging platform, one quarter, six engineers", brief: "You own in-app chat for a ride-hailing app. The company goal this year is fewer cancelled trips.",
      options: [
        { name: "Voice notes for drivers", data: "38% of surveyed drivers say typing while driving is their top chat pain. Build: 8 weeks. Effect on cancellations: unknown." },
        { name: "Read receipts for riders", data: "Most requested chat feature in rider reviews. Build: 4 weeks. Riders who get no reply cancel 2× as often." },
        { name: "Migrate legacy support chat", data: "Removes two on-call pages a week. Build: 10 weeks. No user-facing change." }
      ],
      strong: "Read receipts tie straight to the goal: no reply doubles cancellation, and it ships in 4 weeks, leaving room to start voice notes. Say you give up the on-call relief this quarter, and that a safety incident linked to typing would move voice notes first." },
    { id: "a2", title: "Support chatbot, two squads, one half-year", brief: "Your support bot resolves 40% of chats without an agent. Leadership wants lower cost per contact.",
      options: [
        { name: "Automate refunds end to end", data: "Refund questions are 22% of chats. Needs a payments integration: 12 weeks." },
        { name: "Multilingual answers in 4 more languages", data: "18% of users chat in a language the bot handles poorly. CSAT for them is half the average. Build: 8 weeks." },
        { name: "Better hand-off to agents", data: "Agents spend 3 minutes reading bot history per chat. Build: 6 weeks. Saving per chat is measured, adoption is not." }
      ],
      strong: "Name the goal’s guardrail first: lower cost must not crash CSAT. Refund automation is the biggest cost lever if the integration holds; languages win if you weigh CSAT. A strong answer picks one, states the cost-per-contact target, and names the risk (a payments dependency) with a fallback." },
    { id: "a3", title: "Payments app, one quarter, a fixed marketing budget", brief: "Monthly active users are flat. The board wants growth without raising acquisition spend.",
      options: [
        { name: "Cut payment failures", data: "4% of payments fail; a third of users who hit a failure don’t pay again that month." },
        { name: "Launch a small credit line", data: "Competitors report high uptake. Needs a lending partner and regulatory sign-off: timeline unclear." },
        { name: "Merchant cashback campaign", data: "Last campaign lifted transactions 15% for its six weeks, then fell back." }
      ],
      strong: "Failures are a leak you control: fixing it keeps users you already paid for. The credit line has the bigger prize but an unknown timeline; the campaign is temporary. Name what would change your mind: regulatory sign-off arriving early." },
    { id: "a4", title: "Quick commerce, one year, profit pressure", brief: "Orders grow 30% a year, but contribution per order is negative in half your cities.",
      options: [
        { name: "Expand to five new cities", data: "Each city takes about nine months to reach order density." },
        { name: "Fix margins in existing cities", data: "Raising the free-delivery threshold would lift order value; the effect on frequency is untested." },
        { name: "Launch private-label staples", data: "Private label carries a higher margin. Supplier lead time: 5 months." }
      ],
      strong: "Profit pressure makes expansion the wrong first move. A strong answer fixes margins first with a test of the threshold in two cities, adds private label as the second lever, and states the guardrail: order frequency must not drop more than a set amount." },
    { id: "a5", title: "Home-services marketplace, one quarter", brief: "Bookings are healthy, but 12% of jobs end in a complaint and repeat bookings are falling.",
      options: [
        { name: "Supply incentives", data: "Paying top-rated pros a bonus would keep them on the platform. Cost: high." },
        { name: "Demand promo", data: "A discount on second bookings. Cost: medium. Last promo’s effect after it ended: unknown." },
        { name: "Trust and quality layer", data: "Verified pros, fixed prices, a re-do guarantee. Build: 10 weeks." }
      ],
      strong: "Complaints drive the repeat drop, so a promo treats the symptom. A trust layer goes at the root; supply incentives keep the best pros while it builds. Give up the quick revenue bump of a promo and say so." },
    { id: "a6", title: "B2B SaaS, one quarter, four engineers", brief: "A large customer asks for single sign-on and threatens to churn. Self-serve sign-ups convert poorly.",
      options: [
        { name: "Single sign-on for the big account", data: "12% of revenue. Build: 6 weeks. Three other prospects asked for it." },
        { name: "Self-serve onboarding", data: "Trial-to-paid is 4%; benchmark is 8%. Build: 8 weeks." },
        { name: "New pricing page", data: "Sales says prospects find pricing confusing. Build: 2 weeks." }
      ],
      strong: "Single sign-on protects 12% of revenue and unlocks three prospects: it is table stakes for enterprise, not a one-off. Ship it, run the pricing page in parallel since it is cheap, and give self-serve a date next quarter." }
  ],

  rapid: [
    { id: "r1", map: "design", text: "Design a mobile app for elderly people to manage their medication.", focus: "User segmentation" },
    { id: "r2", map: "design", text: "Design a fridge for blind users.", focus: "Pain points" },
    { id: "r3", map: "design", text: "Improve the in-app chat between riders and drivers.", focus: "Success metrics" },
    { id: "r4", map: "design", text: "Design a product to help first-time investors in India.", focus: "User segmentation" },
    { id: "r5", map: "design", text: "Improve the restaurant discovery experience in a food delivery app.", focus: "Solutions" },
    { id: "r6", map: "design", text: "Design a smart alarm clock.", focus: "MVP & experience" },
    { id: "r7", map: "design", text: "Improve customer support for a payments app.", focus: "Pain points" },
    { id: "r8", map: "design", text: "Design a lift for visually impaired people.", focus: "User segmentation" },
    { id: "r9", map: "design", text: "Improve document signing on mobile.", focus: "Success metrics" },
    { id: "r10", map: "design", text: "Design a feature to reduce grocery out-of-stock frustration.", focus: "Solutions" },
    { id: "r11", map: "design", text: "Design a product for small shop owners to manage credit given to customers.", focus: "MVP & experience" },
    { id: "r12", map: "design", text: "Improve the returns experience for an ecommerce app.", focus: "Success metrics" },
    { id: "r13", map: "strategy", text: "Should a ride-hailing company launch a subscription?", focus: "Strategic choices" },
    { id: "r14", map: "strategy", text: "How would you grow a beauty marketplace’s repeat purchases?", focus: "Identify opportunities" },
    { id: "r15", map: "strategy", text: "Should a messaging app add payments?", focus: "Assess landscape" },
    { id: "r16", map: "strategy", text: "A competitor launched free delivery. What do you do?", focus: "Strategic choices" },
    { id: "r17", map: "strategy", text: "What should a support-automation startup bet on for the next three years?", focus: "Execution roadmap" },
    { id: "r18", map: "strategy", text: "Should a food delivery app enter grocery?", focus: "Assess landscape" },
    { id: "r19", map: "strategy", text: "Grow a payments app’s merchant base by 50% in a year.", focus: "Identify opportunities" },
    { id: "r20", map: "strategy", text: "Build, buy or partner: an AI support agent for a mid-sized ecommerce company.", focus: "Strategic choices" },
    { id: "r21", map: "strategy", text: "How should a job portal respond to AI tools that write applications?", focus: "Strategic choices" },
    { id: "r22", map: "strategy", text: "Set the strategy for a bank entering buy-now-pay-later.", focus: "Success metrics" },
    { id: "r23", map: "strategy", text: "Should a quick-commerce company expand to tier-2 cities?", focus: "Execution roadmap" },
    { id: "r24", map: "strategy", text: "Increase a marketplace’s revenue fivefold in three years.", focus: "Identify opportunities" }
  ],

  closing: ["One clear recommendation", "Success metric and counter-metric", "MVP or phase 1 named", "Riskiest assumption and how to test it", "A 30-second recap"],

  boss: [
    { id: "x1", map: "design", text: "Design a product to help elderly people manage their medication.",
      turns: [
        "Go ahead. Take me through how you’d approach it.",
        "Before you go further: assume you have half the engineers you thought. What changes in your plan?",
        "Here’s some data. 60% of missed doses come from 15% of users, and we don’t know whether they live alone. What do you do with that?",
        "Why not just build a reminder notification and call it done?",
        "Leadership now wants something live in six weeks. What ships?",
        "Give me your recommendation in 30 seconds."] },
    { id: "x2", map: "strategy", text: "Should a food delivery company launch a grocery business?",
      turns: [
        "Walk me through your approach.",
        "The CFO says no new capital this year. Does your answer survive?",
        "Our data: grocery orders in a pilot city had 40% higher basket value but 2× the delivery cost. Make sense of that.",
        "A competitor already has 400 dark stores. Why would we win?",
        "We now have nine months, not three years. What’s the plan?",
        "Recommendation in 30 seconds, please."] },
    { id: "x3", map: "design", text: "Improve the chat experience between riders and drivers.",
      turns: [
        "Start wherever you like.",
        "Drivers say they barely use chat. Riders say they use it all the time. Who are you designing for?",
        "Data says 30% of chats happen in the last two minutes before pickup, and cancellations are highest there. What does that tell you?",
        "Your idea sounds expensive. What would you cut?",
        "Legal says no message content can be stored for analysis. How do you measure success now?",
        "Close it out in 30 seconds."] },
    { id: "x4", map: "strategy", text: "A payments app wants to triple merchant revenue in three years. What’s the strategy?",
      turns: [
        "How would you structure this?",
        "Assume merchant fees can’t rise: regulation caps them. Where does growth come from now?",
        "Data: 70% of revenue comes from 10% of merchants, and their growth has slowed. What do you conclude?",
        "Why not just acquire a lending startup?",
        "You get one team for the first year. What does it build?",
        "Thirty-second recommendation."] }
  ]
};

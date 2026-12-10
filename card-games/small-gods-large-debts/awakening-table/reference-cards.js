// SGLD v0.10-P — editable candidate reference faces, NOT approved illustrations or print files.
// Runtime text and approved Boon/Covenant historical data; no change to rules engine.
export const referenceCards=Object.freeze([
  {
    "id": "M06",
    "name": "A Beautiful Mistake",
    "family": "Miracle",
    "cost": 4,
    "glory": 1,
    "effect": "Gain 1 Glory; recycle a second Miracle or awaken a Titan for free.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M11",
    "name": "Beautiful Fraud",
    "family": "Miracle",
    "cost": 6,
    "glory": 1,
    "effect": "Gain 1 Glory; steal up to 2 Devotion.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M12",
    "name": "Shared Delusion",
    "family": "Miracle",
    "cost": 6,
    "glory": 2,
    "effect": "Gain 2 Glory; another god gains 1 Devotion.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M13",
    "name": "The Grand Promise",
    "family": "Miracle",
    "cost": 7,
    "glory": 2,
    "effect": "Gain 2 Glory (3 Glory alternative retained for internal comparison only).",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M14",
    "name": "Neon Ascension",
    "family": "Miracle",
    "cost": 7,
    "glory": 2,
    "effect": "Gain 2 Glory; sponsor gains 1 Devotion if sponsored.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M15",
    "name": "The Half-Finished World",
    "family": "Miracle",
    "cost": 7,
    "glory": 2,
    "effect": "Gain 2 Glory; recycle a second Miracle or awaken a Titan for free.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M16",
    "name": "Infinite Encore",
    "family": "Miracle",
    "cost": 8,
    "glory": 2,
    "effect": "Gain 2 Glory and 2 Devotion.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M17",
    "name": "Blackout Benediction",
    "family": "Miracle",
    "cost": 8,
    "glory": 2,
    "effect": "Gain 2 Glory; another god loses 2 Devotion.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "M18",
    "name": "A Favor From Heaven",
    "family": "Miracle",
    "cost": 8,
    "glory": 2,
    "effect": "Gain 2 Glory; sponsor chooses an opponent to lose 2 Devotion if sponsored.",
    "source": "v0.9.3-P engine; candidate control"
  },
  {
    "id": "GB01",
    "name": "THE FIRST OFFERING",
    "family": "Good Boon",
    "effect": "Gain 2 Devotion. Choose another god; they gain 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB02",
    "name": "A THOUSAND KNEEL",
    "family": "Good Boon",
    "effect": "Gain 1 Glory. Choose another god; they may pay you 2 Devotion to gain 1 Glory.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB03",
    "name": "UNBURDENED MIRACLE",
    "family": "Good Boon",
    "effect": "The first Miracle you perform this turn costs 2 less Devotion (minimum 1). If it is sponsored, its sponsor gains 1 Devotion after it resolves. If you perform no Miracle this turn, gain 1 Devotion at the end of your turn.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB04",
    "name": "MERCY OF STRANGERS",
    "family": "Good Boon",
    "effect": "Choose another god. They may give you 1 Devotion. If they do, you and they each gain 2 Devotion from the supply. If they decline, you gain 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB05",
    "name": "LANTERN AGAINST DEBT",
    "family": "Good Boon",
    "effect": "If you owe a live Covenant, gain 3 Devotion. Otherwise, gain 2 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB06",
    "name": "THE OPEN GATE",
    "family": "Good Boon",
    "effect": "Privately draw 2 Miracle cards. Then put any 2 Miracle cards from your hand face down on the bottom of the Miracle draw pile in any order.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB07",
    "name": "GOLDEN SIGNATURE",
    "family": "Good Boon",
    "effect": "If you sponsor a live Covenant, gain 1 Glory; choose one borrower you currently sponsor, and they gain 1 Devotion. Otherwise, gain 2 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "GB08",
    "name": "THE FAVOR EVERYONE SAW",
    "family": "Good Boon",
    "effect": "Gain 1 Glory. Choose another god; they gain 1 Glory.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB01",
    "name": "TITHE OF THE FORGOTTEN",
    "family": "Bad Boon",
    "effect": "Lose up to 2 Devotion. Choose another god; they gain 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB02",
    "name": "A PUBLIC UNMAKING",
    "family": "Bad Boon",
    "effect": "Lose 1 Glory.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB03",
    "name": "THE WRONG RECIPIENT",
    "family": "Bad Boon",
    "effect": "Choose an opponent tied for the most Glory among your opponents. They gain 2 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB04",
    "name": "UNWELCOME INTEREST",
    "family": "Bad Boon",
    "effect": "Lose up to 1 Devotion. If you are a borrower or sponsor in a live Covenant, choose one counterparty to a live Covenant involving you; they gain 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB05",
    "name": "OFFERINGS TO ASH",
    "family": "Bad Boon",
    "effect": "If you have at least 8 Devotion when this Boon resolves, lose up to 3 Devotion. Otherwise, lose up to 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB06",
    "name": "THE DOOR CLOSES",
    "family": "Bad Boon",
    "effect": "Miracles cost 2 additional Devotion this turn. If you perform no Miracle this turn, lose up to 1 Devotion after your action.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB07",
    "name": "ENVY OF HEAVEN",
    "family": "Bad Boon",
    "effect": "Choose two different other gods. Each gains 1 Devotion; you gain nothing.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "BB08",
    "name": "A CROWN OF DUST",
    "family": "Bad Boon",
    "effect": "If you are tied for the most Glory, lose 1 Glory. Otherwise, lose up to 1 Devotion; choose another god with more Glory than you, and they gain 1 Devotion.",
    "source": "Approved Boon manifest v0.6-A"
  },
  {
    "id": "C01",
    "name": "A Mere Formality",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Your signature is mostly ceremonial.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C02",
    "name": "No Strings Attached",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "The strings are invisible.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C03",
    "name": "Friendly Arrangement",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Friends do not ask for collateral.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C04",
    "name": "Tomorrow’s Problem",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "The calendar has concerns.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C05",
    "name": "A Modest Favor",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Nothing too extravagant. Probably.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C06",
    "name": "Written in Starlight",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "The stars requested copies.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C07",
    "name": "Please Initial Here",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "And here. And here.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C08",
    "name": "Promissory Prayer",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "A promise is a kind of worship.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C09",
    "name": "Faith-Based Financing",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "No miracles until approved.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C10",
    "name": "Before the Music Stops",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Interest keeps perfect time.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C11",
    "name": "Divine IOU",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "This counts as divine intervention.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C12",
    "name": "The Fine Print",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Large consequences in small letters.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C13",
    "name": "Signed at Midnight",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "The ink has not dried.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C14",
    "name": "Just This Once",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "As always, a dangerous phrase.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C15",
    "name": "Everything Is Temporary",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Especially liquidity.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C16",
    "name": "A Little Interest",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Really, hardly any at all.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C17",
    "name": "Witnessed by No One",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "No mortal saw a thing.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  },
  {
    "id": "C18",
    "name": "Promise of Tomorrow",
    "family": "Covenant",
    "effect": "Sponsor contributes 2 Devotion toward a Miracle. Borrower repays 3 at the end of their next personal turn; lose 1 Glory per Devotion unpaid.",
    "flavor": "Tomorrow has retained counsel.",
    "source": "Historical Covenant title/flavor; v1.2-P uniform terms"
  }
].map(Object.freeze));
export const referenceById=Object.freeze(Object.fromEntries(referenceCards.map(c=>[c.id,c])));
export const referenceByName=Object.freeze(Object.fromEntries(referenceCards.map(c=>[c.name.toLowerCase(),c])));

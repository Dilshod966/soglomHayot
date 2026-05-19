export const regions = [
  {
    name: "Toshkent shahri",
    districts: ["Bektemir", "Chilonzor", "Hamza", "Mirobod", "Mirzo Ulug'bek", "Sergeli", "Shayxontohur", "Uchtepa", "Yakkasaroy", "Yunusobod", "Olmazor"]
  },
  {
    name: "Toshkent viloyati",
    districts: ["Angren", "Bekobod", "Bo'ka", "Bo'stonliq", "Chinoz", "Chirchiq", "Oqqo'rg'on", "Ohangaron", "Parkent", "Piskent", "Qibray", "Toshkent tumani", "O'rtachirchiq", "Yangiyo'l", "Yuqorichirchiq", "Zangiota"]
  },
  {
    name: "Samarqand viloyati",
    districts: ["Samarqand shahri", "Bulung'ur", "Ishtixon", "Jomboy", "Kattaqo'rg'on", "Narpay", "Nurobod", "Oqdaryo", "Paxtachi", "Pastdarg'om", "Payariq", "Qo'shrabot", "Toyloq", "Urgut"]
  },
  {
    name: "Farg'ona viloyati",
    districts: ["Farg'ona shahri", "Oltiariq", "Bag'dod", "Beshariq", "Buvayda", "Dangara", "Furqat", "Qo'qon", "Marg'ilon", "Rishton", "So'x", "Toshloq", "Uchko'prik", "O'zbekiston", "Yozyovon"]
  },
  {
    name: "Andijon viloyati",
    districts: ["Andijon shahri", "Asaka", "Baliqchi", "Bo'z", "Buloqboshi", "Hojaobod", "Izboskan", "Jalaquduq", "Marhamat", "Oltinko'l", "Paxtaobod", "Qo'rg'ontepa", "Shahrixon", "Ulug'nor", "Xo'jaobod"]
  },
  {
    name: "Namangan viloyati",
    districts: ["Namangan shahri", "Chortoq", "Chust", "Kosonsoy", "Mingbuloq", "Norin", "Pop", "To'raqo'rg'on", "Uchqo'rg'on", "Yangiqo'rg'on"]
  },
  {
    name: "Buxoro viloyati",
    districts: ["Buxoro shahri", "G'ijduvon", "Jondor", "Kogon", "Olot", "Peshku", "Qorovulbozor", "Romitan", "Shofirkon", "Vobkent"]
  },
  {
    name: "Xorazm viloyati",
    districts: ["Urganch shahri", "Bog'ot", "Gurlan", "Xiva", "Xonqa", "Qo'shko'pir", "Shovot", "Tuproqqal'a", "Urganch tumani", "Yangiariq", "Yangibozor"]
  },
  {
    name: "Qashqadaryo viloyati",
    districts: ["Qarshi shahri", "Chiroqchi", "Dehqonobod", "G'uzor", "Kasbi", "Kitob", "Koson", "Mirishkor", "Muborak", "Nishon", "Qamashi", "Shahrisabz", "Yakkabog'"]
  },
  {
    name: "Surxondaryo viloyati",
    districts: ["Termiz shahri", "Angor", "Bandixon", "Boysun", "Denov", "Jarqo'rg'on", "Muzrabot", "Oltinsoy", "Qiziriq", "Qumqo'rg'on", "Sariosiyo", "Sherobod", "Sho'rchi", "Uzun"]
  },
  {
    name: "Jizzax viloyati",
    districts: ["Jizzax shahri", "Arnasoy", "Baxmal", "Do'stlik", "Forish", "G'allaorol", "Mirzacho'l", "Paxtakor", "Sharof Rashidov", "Yangiobod", "Zafarobod", "Zarbdor", "Zomin"]
  },
  {
    name: "Sirdaryo viloyati",
    districts: ["Guliston shahri", "Boyovut", "Gurlen", "Oqoltin", "Sardoba", "Sayxunobod", "Shirin", "Xovos", "Mirzaobod"]
  },
  {
    name: "Navoiy viloyati",
    districts: ["Navoiy shahri", "Karmana", "Konimex", "Navbahor", "Nurota", "Qiziltepa", "Tomdi", "Uchquduq", "Xatirchi"]
  },
  {
    name: "Qoraqalpog'iston",
    districts: ["Nukus shahri", "Amudaryo", "Beruniy", "Chimboy", "Ellikkala", "Kegeyli", "Mo'ynoq", "Nukus tumani", "Qanliko'l", "Qo'ng'irot", "Shumanay", "Taxtako'pir", "To'rtko'l", "Xo'jayli"]
  }
];

// Mahallalar — district name → mahalla list
// Empty array = no data → manual text input shown
export const mahallalar = {
  // Xorazm viloyati
  "Urganch shahri": [
    "Bog'ot", "Bo'ston", "Dilorom", "Gilkor", "Hamza", "Ko'hna shahar",
    "Mashrab", "Mehnat", "Mustaqillik", "Navbahor", "Navruz", "Paxtakor",
    "Tinchlik", "To'lqin", "Yoshlik", "Yangi hayot", "Xorazm",
  ],
  "Bog'ot": [
    "Bog'ot", "Gurlan", "Qo'shko'pir", "Xonqa", "Yangiariq",
  ],
  "Gurlan": [
    "Gurlan markazi", "Hazorasp", "Ko'hna Urganch", "Shovot",
  ],
  "Xiva": [
    "Ichan qal'a", "Toshhovli", "Pahlavon Mahmud", "Ogahiy",
    "Navruz", "Bog'lot", "Al-Xorazmiy", "Avesto",
  ],
  "Xonqa": [
    "Xonqa markazi", "Qorovulbozor", "Yangibozor", "Hazorasp",
  ],
  "Qo'shko'pir": [
    "Qo'shko'pir markazi", "Bog'dod", "Yangi qo'shko'pir",
  ],
  "Shovot": [
    "Shovot markazi", "Pitnak", "Xazarasp",
  ],
  "Tuproqqal'a": [
    "Tuproqqal'a markazi", "Qo'ng'irot yo'li", "Yangi tuproqqal'a",
  ],
  "Urganch tumani": [
    "Urganch tumani markazi", "Yangibozor", "Hazorasp",
  ],
  "Yangiariq": [
    "Chakir", "Po'rsang", "Tagan", "Shixbog'i", "Yangiariq", "G'altak",
    "Gulshanda", "Arboblar", "Sardorlar", "Qo'ng'irot", "Angiariq",
    "Kattabog'", "Jaloil", "Xo'jalar", "Oqmachit", "Tuzloq", "Ostona",
    "Qo'riqtom", "Shirsholi", "Qo'shloq", "Yangiobod", "Achchiqquyi",
    "Gulbog'", "Boyot", "Ulug'bek", "Sherobod", "Qarmish", "Vakillar",
    "Chiqirchi", "Do'stlik", "Egrisolma", "Urganch", "Uyg'ur", "Savgan",
    "Ogahiy", "Saburzon", "Yangi yer",
  ],
  "Yangibozor": [
    "Yangibozor markazi", "Gurlan yo'li",
  ],
};

export const weekDays = [
  { key: "monday", label: "Du" },
  { key: "tuesday", label: "Se" },
  { key: "wednesday", label: "Cho" },
  { key: "thursday", label: "Pa" },
  { key: "friday", label: "Ju" },
  { key: "saturday", label: "Sha" },
  { key: "sunday", label: "Ya" },
];

export const weekDaysFull = {
  monday: "Dushanba",
  tuesday: "Seshanba",
  wednesday: "Chorshanba",
  thursday: "Payshanba",
  friday: "Juma",
  saturday: "Shanba",
  sunday: "Yakshanba",
};

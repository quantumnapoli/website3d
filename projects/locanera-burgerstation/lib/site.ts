/**
 * Dati del locale. Fonti: sito ufficiale ocaneraburgerstation.com e schede
 * pubbliche (Cylex, LocalShop24, Restaurant Guru, Glovo, Uber Eats), dicembre 2026.
 */
export const SITE = {
  name: "L'Oca Nera",
  fullName: "L'Oca Nera Burger Station",
  phone: "081 1827 1898",
  phoneHref: "tel:+3908118271898",
  address: {
    street: "Via Francesco Cilea, 119",
    cap: "80127",
    city: "Napoli",
    zone: "Vomero"
  },
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=L'Oca+Nera+Burger+Station+Via+Francesco+Cilea+119+80127+Napoli",
  mapsEmbed:
    "https://www.google.com/maps?q=L'Oca+Nera+Burger+Station,+Via+Francesco+Cilea+119,+80127+Napoli&output=embed",
  officialUrl: "https://www.ocaneraburgerstation.com/",
  delivery: {
    glovo: "https://glovoapp.com/it/en/naples/loca-nera-burger-station-nap/",
    ubereats: "https://www.ubereats.com/it-IT/napoli/food-delivery/loca-nera-burger-station/YCkbEQLgT9isVaMcBy0O4w/"
  },
  socials: {
    instagram: "https://www.instagram.com/locanera_burgerstation/"
  },
  /**
   * Le fonti pubbliche non concordano sugli orari (pranzo circa 12-15:30,
   * sera dalle 18 fino a notte, domenica solo sera). Da confermare col
   * locale: finché è null il sito invita a chiamare.
   */
  orari: null as null | { giorno: string; ore: string }[]
};

export const SERVIZI = ["Asporto", "Consegna a domicilio", "Glovo", "Uber Eats"];

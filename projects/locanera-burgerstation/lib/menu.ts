export type MenuItem = {
  name: string;
  /** ingredienti come li scrive il sito ufficiale; null se non ancora pubblicati */
  desc: string | null;
  price: number;
};

export type MenuGroup = { name: string; items: MenuItem[] };

/**
 * I burger del menu ufficiale (ocaneraburgerstation.com, dicembre 2026).
 * Oca Nera e Pig sono in carta ma i loro ingredienti non erano leggibili:
 * vanno completati dal locale. Prezzi e disponibilità li conferma il locale.
 */
export const MENU: MenuGroup[] = [
  {
    name: "Podolica",
    items: [
      { name: "Oca Nera", desc: null, price: 12 },
      {
        name: "Desmond",
        desc: "Hamburger di Podolica, provola, bacon croccante, crema di melanzane, maionese al basilico.",
        price: 12
      },
      {
        name: "Darby",
        desc: "Hamburger di Podolica, provola, pomodoro, granella di speck, schiacciatina di patate alle erbe, maionese alla rucola.",
        price: 12
      },
      {
        name: "Donkey",
        desc: "Hamburger di Podolica, bacon, cipolla caramellata, cheddar americano.",
        price: 11
      },
      {
        name: "Jordan",
        desc: "Hamburger, bacon, cheddar, pulled pork con fonduta di cheddar e patate.",
        price: 12
      }
    ]
  },
  {
    name: "Pollo",
    items: [
      {
        name: "Chives",
        desc: "Schiacciatina di patate alle erbe, rucola selvatica, hamburger di pollo, provola, maionese al limone homemade.",
        price: 10
      },
      {
        name: "Ollop",
        desc: "Hamburger di pollo croccante fritto, pomodoro, insalata, emmental.",
        price: 10
      }
    ]
  },
  {
    name: "Maiale",
    items: [
      {
        name: "Kieran",
        desc: "Salsiccia di maiale nero, friarielli, provola crispy, maionese ai 4 pepi.",
        price: 10
      },
      { name: "Pig", desc: null, price: 12 }
    ]
  },
  {
    name: "Veg",
    items: [
      { name: "Crispy Cecil", desc: "Burger di ceci, provola, misticanza, salsa goose.", price: 9 },
      {
        name: "Pink Veg",
        desc: "Burger di patate aromatizzato, salsa vegana alla rapa rossa, misticanza.",
        price: 9
      }
    ]
  }
];

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const formatPrice = (value: number) => `€ ${value.toFixed(2).replace(".", ",")}`;

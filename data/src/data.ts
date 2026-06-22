export interface Manga {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  author: string;
  status: "ONGOING" | "COMPLETED";
  views: number;
  rating: number;
  genres: string[];
}

export interface Chapter {
  id: string;
  mangaId: string;
  chapterNumber: number;
  title: string;
  pages: string[];
  createdAt: string;
}

export const GENRES = [
  "Action", "Adventure", "Fantasy", "Sci-Fi", "Shounen", "Romance", "Drama"
];

export const MOCK_MANGAS: Manga[] = [
  {
    id: "m1",
    title: "The Architect's Awakening",
    description: "In a world governed by digital laws, a senior developer awakens with the ability to rewrite reality using forbidden API calls.",
    coverUrl: "https://images.unsplash.com/photo-1541562232579-512a21360020?auto=format&fit=crop&q=80&w=600",
    author: "CodeMaster99",
    status: "ONGOING",
    views: 1250400,
    rating: 4.8,
    genres: ["Action", "Sci-Fi"]
  },
  {
    id: "m2",
    title: "Domain Driven Death",
    description: "A dark fantasy where domains are physical realms and only the strongest boundary contexts survive.",
    coverUrl: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&q=80&w=600",
    author: "Evans Fan",
    status: "ONGOING",
    views: 890000,
    rating: 4.5,
    genres: ["Fantasy", "Action"]
  },
  {
    id: "m3",
    title: "Refactoring Reality",
    description: "When the universe's codebase becomes spaghetti, one hero must refactor everything before the Great Crash.",
    coverUrl: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&q=80&w=600",
    author: "Clean Coder",
    status: "COMPLETED",
    views: 2100000,
    rating: 4.9,
    genres: ["Sci-Fi", "Adventure"]
  },
  {
    id: "m4",
    title: "The Shadow Monarch",
    description: "Rising from the shadows of legacy systems to become the ultimate full-stack monarch.",
    coverUrl: "https://images.unsplash.com/photo-1605806616949-1e87b487cb2a?auto=format&fit=crop&q=80&w=600",
    author: "Solo Dev",
    status: "ONGOING",
    views: 3500000,
    rating: 4.7,
    genres: ["Action", "Fantasy", "Shounen"]
  }
];

export const MOCK_CHAPTERS: Chapter[] = [
  {
    id: "c1",
    mangaId: "m1",
    chapterNumber: 1,
    title: "Hello World",
    pages: [
      "https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1604964432806-254d07c11f32?auto=format&fit=crop&q=80&w=800"
    ],
    createdAt: "2023-10-01T12:00:00Z"
  },
  {
    id: "c2",
    mangaId: "m1",
    chapterNumber: 2,
    title: "The Missing Semicolon",
    pages: [
      "https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&q=80&w=800"
    ],
    createdAt: "2023-10-08T12:00:00Z"
  },
  {
    id: "c3",
    mangaId: "m1",
    chapterNumber: 3,
    title: "Merge Conflict",
    pages: [
      "https://images.unsplash.com/photo-1614729939124-03290b01af95?auto=format&fit=crop&q=80&w=800",
      "https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=800"
    ],
    createdAt: "2023-10-15T12:00:00Z"
  }
];

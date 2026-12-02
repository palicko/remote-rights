// Prototype-only data. Providers are illustrative, not real availability.

export interface Movie {
	id: string;
	title: string;
	year: number;
	runtime: number;
	genres: string[];
	poster: string;
	favorite: boolean;
	/** TMDB vote average, 0–10. Mock values. */
	rating: number;
	tagline: string;
	seenByFriend?: boolean;
	providers: string[];
}

const tmdb = (path: string) => `https://image.tmdb.org/t/p/w500/${path}.jpg`;

export const players = {
	picker: { name: 'Alex', initial: 'A', avatar: '/art/avatar-alex.webp' },
	friend: { name: 'Sam', initial: 'S', avatar: '/art/avatar-sam.webp' }
};

export const session = { day: 'Friday', time: '20:30' };

export const watchlist: Movie[] = [
	{
		id: 'dune2',
		rating: 8.2,
		tagline: 'Long live the fighters.',
		title: 'Dune: Part Two',
		year: 2024,
		runtime: 166,
		genres: ['Sci-Fi', 'Adventure'],
		poster: tmdb('1pdfLvkbY9ohJlCjQH2CZjjYVvJ'),
		favorite: true,
		providers: ['Max']
	},
	{
		id: 'spirited',
		rating: 8.5,
		tagline: 'The tunnel led Chihiro to a mysterious town.',
		title: 'Spirited Away',
		year: 2001,
		runtime: 125,
		genres: ['Animation', 'Fantasy'],
		poster: tmdb('39wmItIWsg5sZMyRUHLkWBcuVCM'),
		favorite: true,
		providers: ['Netflix']
	},
	{
		id: 'godfather',
		rating: 8.7,
		tagline: "An offer you can't refuse.",
		title: 'The Godfather',
		year: 1972,
		runtime: 175,
		genres: ['Crime', 'Drama'],
		poster: tmdb('3bhkrj58Vtu7enYsRolD1fZdja1'),
		favorite: false,
		providers: ['SkyShowtime']
	},
	{
		id: 'parasite',
		rating: 8.5,
		tagline: 'Act like you own the place.',
		title: 'Parasite',
		year: 2019,
		runtime: 133,
		genres: ['Thriller', 'Drama'],
		poster: tmdb('7IiTTgloJzvGI1TAYymCfbfl3vT'),
		favorite: true,
		seenByFriend: true,
		providers: ['Rent']
	},
	{
		id: 'oppenheimer',
		rating: 8.1,
		tagline: 'The world forever changes.',
		title: 'Oppenheimer',
		year: 2023,
		runtime: 181,
		genres: ['Drama', 'History'],
		poster: tmdb('8Gxv8gSFCU0XGDykEGv7zR1n2ua'),
		favorite: false,
		providers: ['SkyShowtime']
	},
	{
		id: 'her',
		rating: 7.9,
		tagline: 'A Spike Jonze love story.',
		title: 'Her',
		year: 2013,
		runtime: 126,
		genres: ['Romance', 'Sci-Fi'],
		poster: tmdb('eCOtqtfvn7mxGl6nfmq4b1exJRc'),
		favorite: false,
		providers: ['Rent']
	},
	{
		id: 'budapest',
		rating: 8.0,
		tagline: 'A murder case of Madam D.',
		title: 'The Grand Budapest Hotel',
		year: 2014,
		runtime: 100,
		genres: ['Comedy'],
		poster: tmdb('eWdyYQreja6JGCzqHWXpWHDrrPo'),
		favorite: true,
		providers: ['Disney+']
	},
	{
		id: 'interstellar',
		rating: 8.4,
		tagline: 'Mankind was born on Earth. It was never meant to die here.',
		title: 'Interstellar',
		year: 2014,
		runtime: 169,
		genres: ['Sci-Fi', 'Drama'],
		poster: tmdb('gEU2QniE6E77NI6lCU6MxlNBvIx'),
		favorite: false,
		seenByFriend: true,
		providers: ['Netflix']
	},
	{
		id: 'br2049',
		rating: 7.6,
		tagline: 'The key to the future is finally unearthed.',
		title: 'Blade Runner 2049',
		year: 2017,
		runtime: 164,
		genres: ['Sci-Fi', 'Mystery'],
		poster: tmdb('gajva2L0rPYkEWjzgFlBXCAVBE5'),
		favorite: true,
		providers: ['Netflix']
	},
	{
		id: 'madmax',
		rating: 7.6,
		tagline: 'What a lovely day.',
		title: 'Mad Max: Fury Road',
		year: 2015,
		runtime: 120,
		genres: ['Action'],
		poster: tmdb('hA2ple9q4qnwxp3hKVNhroipsir'),
		favorite: false,
		providers: ['Max']
	},
	{
		id: 'knives',
		rating: 7.8,
		tagline: 'Hell, any of them could have done it.',
		title: 'Knives Out',
		year: 2019,
		runtime: 130,
		genres: ['Mystery', 'Comedy'],
		poster: tmdb('pThyQovXQrw2m0s9x82twj48Jq4'),
		favorite: false,
		providers: ['Prime Video']
	},
	{
		id: 'lalaland',
		rating: 7.9,
		tagline: 'Here’s to the fools who dream.',
		title: 'La La Land',
		year: 2016,
		runtime: 128,
		genres: ['Romance', 'Music'],
		poster: tmdb('uDO8zWDhfWwoFdKS4fzkUJt0Rf0'),
		favorite: false,
		providers: ['Rent']
	},
	{
		id: 'eeaao',
		rating: 7.8,
		tagline: 'The universe is so much bigger than you realize.',
		title: 'Everything Everywhere All at Once',
		year: 2022,
		runtime: 139,
		genres: ['Sci-Fi', 'Comedy'],
		poster: tmdb('w3LxiVYdWWRvEVdn5RYq6jIqkb1'),
		favorite: true,
		providers: ['Prime Video']
	},
	{
		id: 'arrival',
		rating: 7.6,
		tagline: 'Why are they here?',
		title: 'Arrival',
		year: 2016,
		runtime: 116,
		genres: ['Sci-Fi', 'Drama'],
		poster: tmdb('x2FJsf1ElAgr63Y3PNPtJrcmpoe'),
		favorite: false,
		providers: ['Netflix']
	}
];

export const byId = (id: string) => watchlist.find((m) => m.id === id)!;
export const hours = (min: number) => `${Math.floor(min / 60)}h ${min % 60}m`;

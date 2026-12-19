export interface CityOption {
  name: string;
  country: string;
  lat: number;
  lng: number;
  label: string;
  timeZone: string;
}

type CityRow = [name: string, country: string, lat: number, lng: number];

const CITY_GROUPS: { timeZone: string; cities: CityRow[] }[] = [
  {
    timeZone: "America/New_York",
    cities: [
      ["New York", "United States", 40.7128, -74.006],
      ["Miami", "United States", 25.7617, -80.1918],
      ["Orlando", "United States", 28.5383, -81.3792],
      ["Tampa", "United States", 27.9506, -82.4572],
      ["Jacksonville", "United States", 30.3322, -81.6557],
      ["Atlanta", "United States", 33.749, -84.388],
      ["Washington", "United States", 38.9072, -77.0369],
      ["Philadelphia", "United States", 39.9526, -75.1652],
      ["Boston", "United States", 42.3601, -71.0589],
      ["Charlotte", "United States", 35.2271, -80.8431],
      ["Detroit", "United States", 42.3314, -83.0458],
      ["Columbus", "United States", 39.9612, -82.9988],
      ["Indianapolis", "United States", 39.7684, -86.1581],
      ["Nashville", "United States", 36.1627, -86.7816],
      ["Toronto", "Canada", 43.6532, -79.3832],
      ["Ottawa", "Canada", 45.4215, -75.6972],
      ["Montreal", "Canada", 45.5019, -73.5674],
      ["Birmingham", "United States", 33.5186, -86.8104],
    ],
  },
  {
    timeZone: "America/Chicago",
    cities: [
      ["Chicago", "United States", 41.8781, -87.6298],
      ["Houston", "United States", 29.7604, -95.3698],
      ["Dallas", "United States", 32.7767, -96.797],
      ["Austin", "United States", 30.2672, -97.7431],
      ["San Antonio", "United States", 29.4241, -98.4936],
      ["Fort Worth", "United States", 32.7555, -97.3308],
      ["Minneapolis", "United States", 44.9778, -93.265],
      ["New Orleans", "United States", 29.9511, -90.0715],
      ["Kansas City", "United States", 39.0997, -94.5786],
      ["St. Louis", "United States", 38.627, -90.1994],
      ["Milwaukee", "United States", 43.0389, -87.9065],
      ["Memphis", "United States", 35.1495, -90.049],
      ["Winnipeg", "Canada", 49.8951, -97.1384],
      ["Mexico City", "Mexico", 19.4326, -99.1332],
      ["Guadalajara", "Mexico", 20.6597, -103.3496],
      ["Monterrey", "Mexico", 25.6866, -100.3161],
    ],
  },
  {
    timeZone: "America/Denver",
    cities: [
      ["Denver", "United States", 39.7392, -104.9903],
      ["Salt Lake City", "United States", 40.7608, -111.891],
      ["Albuquerque", "United States", 35.0844, -106.6504],
      ["El Paso", "United States", 31.7619, -106.485],
      ["Calgary", "Canada", 51.0447, -114.0719],
      ["Edmonton", "Canada", 53.5461, -113.4938],
    ],
  },
  {
    timeZone: "America/Phoenix",
    cities: [["Phoenix", "United States", 33.4484, -112.074]],
  },
  {
    timeZone: "America/Los_Angeles",
    cities: [
      ["Los Angeles", "United States", 34.0522, -118.2437],
      ["San Diego", "United States", 32.7157, -117.1611],
      ["San Francisco", "United States", 37.7749, -122.4194],
      ["San Jose", "United States", 37.3382, -121.8863],
      ["Sacramento", "United States", 38.5816, -121.4944],
      ["Seattle", "United States", 47.6062, -122.3321],
      ["Portland", "United States", 45.5152, -122.6784],
      ["Las Vegas", "United States", 36.1699, -115.1398],
      ["Vancouver", "Canada", 49.2827, -123.1207],
    ],
  },
  {
    timeZone: "America/Anchorage",
    cities: [["Anchorage", "United States", 61.2181, -149.9003]],
  },
  {
    timeZone: "Pacific/Honolulu",
    cities: [["Honolulu", "United States", 21.3069, -157.8583]],
  },
  {
    timeZone: "America/Toronto",
    cities: [
      ["Mississauga", "Canada", 43.589, -79.6441],
      ["Hamilton", "Canada", 43.2557, -79.8711],
      ["London", "Canada", 42.9849, -81.2453],
    ],
  },
  {
    timeZone: "America/Halifax",
    cities: [["Halifax", "Canada", 44.6488, -63.5752]],
  },
  {
    timeZone: "America/Sao_Paulo",
    cities: [
      ["São Paulo", "Brazil", -23.5505, -46.6333],
      ["Rio de Janeiro", "Brazil", -22.9068, -43.1729],
      ["Brasília", "Brazil", -15.7939, -47.8828],
    ],
  },
  {
    timeZone: "America/Argentina/Buenos_Aires",
    cities: [["Buenos Aires", "Argentina", -34.6037, -58.3816]],
  },
  {
    timeZone: "America/Santiago",
    cities: [["Santiago", "Chile", -33.4489, -70.6693]],
  },
  {
    timeZone: "America/Lima",
    cities: [["Lima", "Peru", -12.0464, -77.0428]],
  },
  {
    timeZone: "America/Bogota",
    cities: [
      ["Bogotá", "Colombia", 4.711, -74.0721],
      ["Medellín", "Colombia", 6.2442, -75.5812],
    ],
  },
  {
    timeZone: "America/Caracas",
    cities: [["Caracas", "Venezuela", 10.4806, -66.9036]],
  },
  {
    timeZone: "America/Guayaquil",
    cities: [["Quito", "Ecuador", -0.1807, -78.4678]],
  },
  {
    timeZone: "America/La_Paz",
    cities: [["La Paz", "Bolivia", -16.4897, -68.1193]],
  },
  {
    timeZone: "America/Havana",
    cities: [["Havana", "Cuba", 23.1136, -82.3666]],
  },
  {
    timeZone: "America/Santo_Domingo",
    cities: [["Santo Domingo", "Dominican Republic", 18.4861, -69.9312]],
  },
  {
    timeZone: "America/Puerto_Rico",
    cities: [["San Juan", "Puerto Rico", 18.4655, -66.1057]],
  },
  {
    timeZone: "America/Panama",
    cities: [["Panama City", "Panama", 8.9824, -79.5199]],
  },
  {
    timeZone: "America/Guatemala",
    cities: [["Guatemala City", "Guatemala", 14.6349, -90.5069]],
  },
  {
    timeZone: "Europe/London",
    cities: [
      ["London", "United Kingdom", 51.5072, -0.1276],
      ["Manchester", "United Kingdom", 53.4808, -2.2426],
      ["Birmingham", "United Kingdom", 52.4862, -1.8904],
      ["Leeds", "United Kingdom", 53.8008, -1.5491],
      ["Bradford", "United Kingdom", 53.796, -1.7594],
      ["Glasgow", "United Kingdom", 55.8642, -4.2518],
      ["Edinburgh", "United Kingdom", 55.9533, -3.1883],
      ["Cardiff", "United Kingdom", 51.4816, -3.1791],
      ["Belfast", "United Kingdom", 54.5973, -5.9301],
      ["Dublin", "Ireland", 53.3498, -6.2603],
      ["Lisbon", "Portugal", 38.7223, -9.1393],
    ],
  },
  {
    timeZone: "Africa/Casablanca",
    cities: [
      ["Casablanca", "Morocco", 33.5731, -7.5898],
      ["Rabat", "Morocco", 34.0209, -6.8416],
      ["Marrakesh", "Morocco", 31.6295, -7.9811],
    ],
  },
  {
    timeZone: "Africa/Lagos",
    cities: [
      ["Lagos", "Nigeria", 6.5244, 3.3792],
      ["Abuja", "Nigeria", 9.0765, 7.3986],
      ["Kano", "Nigeria", 12.0022, 8.592],
      ["Accra", "Ghana", 5.6037, -0.187],
    ],
  },
  {
    timeZone: "Africa/Dakar",
    cities: [["Dakar", "Senegal", 14.7167, -17.4677]],
  },
  {
    timeZone: "Europe/Paris",
    cities: [
      ["Paris", "France", 48.8566, 2.3522],
      ["Marseille", "France", 43.2965, 5.3698],
      ["Lyon", "France", 45.764, 4.8357],
      ["Brussels", "Belgium", 50.8503, 4.3517],
      ["Algiers", "Algeria", 36.7538, 3.0588],
      ["Tunis", "Tunisia", 36.8065, 10.1815],
      ["Geneva", "Switzerland", 46.2044, 6.1432],
      ["Amsterdam", "Netherlands", 52.3676, 4.9041],
    ],
  },
  {
    timeZone: "Europe/Berlin",
    cities: [
      ["Berlin", "Germany", 52.52, 13.405],
      ["Frankfurt", "Germany", 50.1109, 8.6821],
      ["Munich", "Germany", 48.1351, 11.582],
      ["Hamburg", "Germany", 53.5511, 9.9937],
      ["Cologne", "Germany", 50.9375, 6.9603],
      ["Vienna", "Austria", 48.2082, 16.3738],
      ["Zurich", "Switzerland", 47.3769, 8.5417],
      ["Prague", "Czechia", 50.0755, 14.4378],
      ["Warsaw", "Poland", 52.2297, 21.0122],
      ["Budapest", "Hungary", 47.4979, 19.0402],
      ["Stockholm", "Sweden", 59.3293, 18.0686],
      ["Oslo", "Norway", 59.9139, 10.7522],
      ["Copenhagen", "Denmark", 55.6761, 12.5683],
    ],
  },
  {
    timeZone: "Europe/Madrid",
    cities: [
      ["Madrid", "Spain", 40.4168, -3.7038],
      ["Barcelona", "Spain", 41.3874, 2.1686],
    ],
  },
  {
    timeZone: "Europe/Rome",
    cities: [
      ["Rome", "Italy", 41.9028, 12.4964],
      ["Milan", "Italy", 45.4642, 9.19],
    ],
  },
  {
    timeZone: "Europe/Athens",
    cities: [["Athens", "Greece", 37.9838, 23.7275]],
  },
  {
    timeZone: "Europe/Helsinki",
    cities: [["Helsinki", "Finland", 60.1699, 24.9384]],
  },
  {
    timeZone: "Europe/Moscow",
    cities: [
      ["Moscow", "Russia", 55.7558, 37.6173],
      ["Kazan", "Russia", 55.7963, 49.1088],
    ],
  },
  {
    timeZone: "Europe/Istanbul",
    cities: [
      ["Istanbul", "Türkiye", 41.0082, 28.9784],
      ["Ankara", "Türkiye", 39.9334, 32.8597],
      ["Bursa", "Türkiye", 40.1885, 29.061],
      ["Konya", "Türkiye", 37.8746, 32.4932],
    ],
  },
  {
    timeZone: "Europe/Sarajevo",
    cities: [
      ["Sarajevo", "Bosnia and Herzegovina", 43.8563, 18.4131],
      ["Tirana", "Albania", 41.3275, 19.8187],
      ["Pristina", "Kosovo", 42.6629, 21.1655],
      ["Skopje", "North Macedonia", 41.9981, 21.4254],
      ["Podgorica", "Montenegro", 42.4304, 19.2594],
    ],
  },
  {
    timeZone: "Asia/Riyadh",
    cities: [
      ["Makkah", "Saudi Arabia", 21.4225, 39.8262],
      ["Madinah", "Saudi Arabia", 24.4672, 39.6111],
      ["Riyadh", "Saudi Arabia", 24.7136, 46.6753],
      ["Jeddah", "Saudi Arabia", 21.4858, 39.1925],
      ["Dammam", "Saudi Arabia", 26.4207, 50.0888],
      ["Taif", "Saudi Arabia", 21.2703, 40.4158],
      ["Abha", "Saudi Arabia", 18.2164, 42.5053],
      ["Khamis Mushait", "Saudi Arabia", 18.3, 42.7333],
      ["Al Namas", "Saudi Arabia", 19.1167, 42.1333],
      ["Buraidah", "Saudi Arabia", 26.326, 43.975],
      ["Tabuk", "Saudi Arabia", 28.3833, 36.5667],
      ["Kuwait City", "Kuwait", 29.3759, 47.9774],
      ["Manama", "Bahrain", 26.2285, 50.586],
      ["Doha", "Qatar", 25.2854, 51.531],
      ["Dubai", "UAE", 25.2048, 55.2708],
      ["Abu Dhabi", "UAE", 24.4539, 54.3773],
      ["Sharjah", "UAE", 25.3463, 55.4209],
      ["Muscat", "Oman", 23.588, 58.3829],
      ["Sanaa", "Yemen", 15.3694, 44.191],
      ["Baghdad", "Iraq", 33.3152, 44.3661],
      ["Basra", "Iraq", 30.5081, 47.7835],
      ["Erbil", "Iraq", 36.1901, 44.0091],
      ["Amman", "Jordan", 31.9539, 35.9106],
      ["Beirut", "Lebanon", 33.8938, 35.5018],
      ["Damascus", "Syria", 33.5138, 36.2765],
    ],
  },
  {
    timeZone: "Asia/Hebron",
    cities: [
      ["Al Quds", "Palestine", 31.7683, 35.2137],
      ["Gaza", "Palestine", 31.5017, 34.4668],
      ["Hebron", "Palestine", 31.5326, 35.0998],
    ],
  },
  {
    timeZone: "Africa/Cairo",
    cities: [
      ["Cairo", "Egypt", 30.0444, 31.2357],
      ["Alexandria", "Egypt", 31.2001, 29.9187],
      ["Khartoum", "Sudan", 15.5007, 32.5599],
      ["Tripoli", "Libya", 32.8872, 13.1913],
    ],
  },
  {
    timeZone: "Africa/Nairobi",
    cities: [
      ["Nairobi", "Kenya", -1.2921, 36.8219],
      ["Mombasa", "Kenya", -4.0435, 39.6682],
      ["Addis Ababa", "Ethiopia", 9.03, 38.74],
      ["Mogadishu", "Somalia", 2.0469, 45.3182],
      ["Dar es Salaam", "Tanzania", -6.7924, 39.2083],
      ["Kampala", "Uganda", 0.3476, 32.5825],
      ["Kigali", "Rwanda", -1.9441, 30.0619],
    ],
  },
  {
    timeZone: "Africa/Johannesburg",
    cities: [
      ["Johannesburg", "South Africa", -26.2041, 28.0473],
      ["Cape Town", "South Africa", -33.9249, 18.4241],
      ["Durban", "South Africa", -29.8587, 31.0218],
      ["Pretoria", "South Africa", -25.7479, 28.2293],
      ["Harare", "Zimbabwe", -17.8252, 31.0335],
      ["Lusaka", "Zambia", -15.3875, 28.3228],
    ],
  },
  {
    timeZone: "Asia/Karachi",
    cities: [
      ["Karachi", "Pakistan", 24.8607, 67.0011],
      ["Lahore", "Pakistan", 31.5204, 74.3587],
      ["Islamabad", "Pakistan", 33.6844, 73.0479],
      ["Peshawar", "Pakistan", 34.0151, 71.5249],
      ["Quetta", "Pakistan", 30.1798, 66.975],
      ["Multan", "Pakistan", 30.1575, 71.5249],
      ["Faisalabad", "Pakistan", 31.4504, 73.135],
      ["Hyderabad", "Pakistan", 25.396, 68.3578],
      ["Kabul", "Afghanistan", 34.5553, 69.2075],
      ["Tashkent", "Uzbekistan", 41.2995, 69.2401],
      ["Almaty", "Kazakhstan", 43.222, 76.8512],
      ["Bishkek", "Kyrgyzstan", 42.8746, 74.5698],
      ["Dushanbe", "Tajikistan", 38.5598, 68.787],
      ["Ashgabat", "Turkmenistan", 37.9601, 58.3261],
      ["Baku", "Azerbaijan", 40.4093, 49.8671],
      ["Tbilisi", "Georgia", 41.7151, 44.8271],
      ["Yerevan", "Armenia", 40.1792, 44.4991],
    ],
  },
  {
    timeZone: "Asia/Kolkata",
    cities: [
      ["Delhi", "India", 28.6139, 77.209],
      ["Mumbai", "India", 19.076, 72.8777],
      ["Bengaluru", "India", 12.9716, 77.5946],
      ["Chennai", "India", 13.0827, 80.2707],
      ["Kolkata", "India", 22.5726, 88.3639],
      ["Hyderabad", "India", 17.385, 78.4867],
      ["Ahmedabad", "India", 23.0225, 72.5714],
      ["Pune", "India", 18.5204, 73.8567],
      ["Lucknow", "India", 26.8467, 80.9462],
      ["Srinagar", "India", 34.0837, 74.7973],
      ["Kozhikode", "India", 11.2588, 75.7804],
      ["Colombo", "Sri Lanka", 6.9271, 79.8612],
      ["Kathmandu", "Nepal", 27.7172, 85.324],
      ["Malé", "Maldives", 4.1755, 73.5093],
    ],
  },
  {
    timeZone: "Asia/Dhaka",
    cities: [
      ["Dhaka", "Bangladesh", 23.8103, 90.4125],
      ["Chattogram", "Bangladesh", 22.3569, 91.7832],
      ["Sylhet", "Bangladesh", 24.8949, 91.8687],
    ],
  },
  {
    timeZone: "Asia/Singapore",
    cities: [
      ["Singapore", "Singapore", 1.3521, 103.8198],
      ["Kuala Lumpur", "Malaysia", 3.139, 101.6869],
      ["Penang", "Malaysia", 5.4141, 100.3288],
      ["Johor Bahru", "Malaysia", 1.4927, 103.7414],
    ],
  },
  {
    timeZone: "Asia/Jakarta",
    cities: [
      ["Jakarta", "Indonesia", -6.2088, 106.8456],
      ["Surabaya", "Indonesia", -7.2575, 112.7521],
      ["Bandung", "Indonesia", -6.9175, 107.6191],
      ["Medan", "Indonesia", 3.5952, 98.6722],
      ["Yogyakarta", "Indonesia", -7.7956, 110.3695],
    ],
  },
  {
    timeZone: "Asia/Bangkok",
    cities: [
      ["Bangkok", "Thailand", 13.7563, 100.5018],
      ["Hanoi", "Vietnam", 21.0278, 105.8342],
      ["Ho Chi Minh City", "Vietnam", 10.8231, 106.6297],
      ["Phnom Penh", "Cambodia", 11.5564, 104.9282],
      ["Yangon", "Myanmar", 16.8409, 96.1735],
    ],
  },
  {
    timeZone: "Asia/Manila",
    cities: [["Manila", "Philippines", 14.5995, 120.9842]],
  },
  {
    timeZone: "Asia/Shanghai",
    cities: [
      ["Beijing", "China", 39.9042, 116.4074],
      ["Shanghai", "China", 31.2304, 121.4737],
      ["Urumqi", "China", 43.8256, 87.6168],
      ["Hong Kong", "Hong Kong", 22.3193, 114.1694],
      ["Taipei", "Taiwan", 25.033, 121.5654],
    ],
  },
  {
    timeZone: "Asia/Tokyo",
    cities: [
      ["Tokyo", "Japan", 35.6762, 139.6503],
      ["Osaka", "Japan", 34.6937, 135.5023],
    ],
  },
  {
    timeZone: "Asia/Seoul",
    cities: [["Seoul", "South Korea", 37.5665, 126.978]],
  },
  {
    timeZone: "Australia/Sydney",
    cities: [
      ["Sydney", "Australia", -33.8688, 151.2093],
      ["Melbourne", "Australia", -37.8136, 144.9631],
      ["Brisbane", "Australia", -27.4698, 153.0251],
    ],
  },
  {
    timeZone: "Australia/Adelaide",
    cities: [["Adelaide", "Australia", -34.9285, 138.6007]],
  },
  {
    timeZone: "Australia/Perth",
    cities: [["Perth", "Australia", -31.9505, 115.8605]],
  },
  {
    timeZone: "Pacific/Auckland",
    cities: [
      ["Auckland", "New Zealand", -36.8509, 174.7645],
      ["Wellington", "New Zealand", -41.2866, 174.7756],
    ],
  },
];

export const CITIES: CityOption[] = CITY_GROUPS.flatMap(({ timeZone, cities }) =>
  cities.map(([name, country, lat, lng]) => ({
    name,
    country,
    lat,
    lng,
    label: `${name}, ${country}`,
    timeZone,
  })),
);

export const POPULAR_CITIES = [
  "Makkah, Saudi Arabia",
  "Madinah, Saudi Arabia",
  "Miami, United States",
  "New York, United States",
  "London, United Kingdom",
  "Toronto, Canada",
  "Chicago, United States",
  "Houston, United States",
  "Los Angeles, United States",
  "Dubai, UAE",
  "Istanbul, Türkiye",
  "Kuala Lumpur, Malaysia",
  "Karachi, Pakistan",
  "Sydney, Australia",
];

import { User, Event, Gift, EventType, SubscriptionPlan } from '@/types';
import { generateId } from '@/utils/helpers';

// Mock users
export const mockUsers: User[] = [
  {
    id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    name: 'John Doe',
    email: 'john@example.com',
    avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=774&q=80',
    createdAt: '2023-01-01T00:00:00.000Z',
    subscription: SubscriptionPlan.PREMIUM,
    subscriptionExpiresAt: '2024-01-01T00:00:00.000Z',
    anonymousMode: false
  },
  {
    id: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
    name: 'Jane Smith',
    email: 'jane@example.com',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=774&q=80',
    createdAt: '2023-02-15T00:00:00.000Z',
    subscription: SubscriptionPlan.FREE,
    anonymousMode: false
  },
  {
    id: 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f',
    name: 'Bob Johnson',
    email: 'bob@example.com',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1180&q=80',
    createdAt: '2023-03-20T00:00:00.000Z',
    subscription: SubscriptionPlan.FREE,
    anonymousMode: false
  }
];

// Mock events
export const mockEvents: Event[] = [
  {
    id: 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a',
    title: 'Wedding Registry',
    description: "John and Jane's wedding registry",
    date: '2023-12-15T00:00:00.000Z',
    location: 'New York, NY',
    coverImage: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    hostId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-06-01T00:00:00.000Z',
    updatedAt: '2023-06-01T00:00:00.000Z',
    isPrivate: false,
    type: EventType.WEDDING,
    code: 'WEDDING2023'
  },
  {
    id: 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b',
    title: 'Baby Shower',
    description: "Jane's baby shower registry",
    date: '2023-08-20T00:00:00.000Z',
    location: 'Los Angeles, CA',
    coverImage: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    hostId: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
    createdAt: '2023-05-15T00:00:00.000Z',
    updatedAt: '2023-05-15T00:00:00.000Z',
    isPrivate: true,
    inviteCode: 'BABY2023',
    type: EventType.BABY_SHOWER,
    code: 'BABY2023'
  },
  {
    id: 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c',
    title: 'Birthday Party',
    description: "Bob's 30th birthday party",
    date: '2023-10-10T00:00:00.000Z',
    location: 'Chicago, IL',
    hostId: 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f',
    createdAt: '2023-07-01T00:00:00.000Z',
    updatedAt: '2023-07-01T00:00:00.000Z',
    isPrivate: false,
    type: EventType.BIRTHDAY,
    code: 'BDAY2023'
  },
  {
    id: 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d',
    title: 'Holiday Gift Exchange',
    description: 'Annual holiday gift exchange',
    date: '2023-12-24T00:00:00.000Z',
    location: 'Virtual',
    coverImage: 'https://images.unsplash.com/photo-1512909006721-3d6018887383?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    hostId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-11-01T00:00:00.000Z',
    updatedAt: '2023-11-01T00:00:00.000Z',
    isPrivate: true,
    inviteCode: 'HOLIDAY2023',
    type: EventType.HOLIDAY,
    code: 'HOLIDAY2023'
  }
];

// Mock gifts
export const mockGifts: Gift[] = [
  {
    id: 'b8c9d0e1-f2a3-4b4c-5d6e-7f8a9b0c1d2e',
    name: 'KitchenAid Stand Mixer',
    description: 'Professional 5 Plus Series 5 Quart Bowl-Lift Stand Mixer',
    price: 399.99,
    image: 'https://images.unsplash.com/photo-1594495894542-a46cc73e081a?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80',
    url: 'https://www.kitchenaid.com/countertop-appliances/stand-mixers/bowl-lift-stand-mixers/p.professional-5-plus-series-5-quart-bowl-lift-stand-mixer.kv25g0xer.html',
    link: 'https://www.kitchenaid.com',
    eventId: 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a',
    createdBy: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-06-01T00:00:00.000Z',
    updatedAt: '2023-06-01T00:00:00.000Z',
    priority: 'high',
    allowMultipleClaims: false,
    allowCollaborativeBuying: false,
    claims: []
  },
  {
    id: 'c9d0e1f2-a3b4-4c5d-6e7f-8a9b0c1d2e3f',
    name: 'Dyson Vacuum Cleaner',
    description: 'V11 Absolute Cordless Vacuum Cleaner',
    price: 699.99,
    image: 'https://images.unsplash.com/photo-1558317374-067fb5f30001?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    url: 'https://www.dyson.com/vacuum-cleaners/cordless/v11/absolute',
    link: 'https://www.dyson.com',
    eventId: 'd4e5f6a7-b8c9-4d0e-1f2a-3b4c5d6e7f8a',
    createdBy: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-06-01T00:00:00.000Z',
    updatedAt: '2023-06-01T00:00:00.000Z',
    priority: 'medium',
    allowMultipleClaims: true,
    allowCollaborativeBuying: false,
    claims: []
  },
  {
    id: 'd0e1f2a3-b4c5-4d6e-7f8a-9b0c1d2e3f4a',
    name: 'Baby Crib',
    description: 'Convertible 4-in-1 Crib',
    price: 299.99,
    image: 'https://images.unsplash.com/photo-1586105449897-20b5efeb3233?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    url: 'https://www.example.com/baby-crib',
    link: 'https://www.example.com',
    eventId: 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b',
    createdBy: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
    claimedBy: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    claimedAt: '2023-07-01T00:00:00.000Z',
    createdAt: '2023-05-15T00:00:00.000Z',
    updatedAt: '2023-05-15T00:00:00.000Z',
    priority: 'high',
    claims: [
      {
        userId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        claimedAt: '2023-07-01T00:00:00.000Z',
        purchased: false,
        anonymous: false
      }
    ],
    allowMultipleClaims: false,
    allowCollaborativeBuying: false
  },
  {
    id: 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b',
    name: 'Baby Monitor',
    description: 'Video Baby Monitor with Camera and Audio',
    price: 149.99,
    image: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    url: 'https://www.example.com/baby-monitor',
    link: 'https://www.example.com',
    eventId: 'e5f6a7b8-c9d0-4e1f-2a3b-4c5d6e7f8a9b',
    createdBy: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
    createdAt: '2023-05-15T00:00:00.000Z',
    updatedAt: '2023-05-15T00:00:00.000Z',
    priority: 'medium',
    allowMultipleClaims: false,
    allowCollaborativeBuying: true,
    claims: [],
    contributions: [
      {
        userId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
        amount: 50,
        message: "Happy to contribute!",
        timestamp: '2023-07-15T00:00:00.000Z',
        anonymous: false
      }
    ]
  },
  {
    id: 'f2a3b4c5-d6e7-4f8a-9b0c-1d2e3f4a5b6c',
    name: 'PlayStation 5',
    description: 'Sony PlayStation 5 Console',
    price: 499.99,
    image: 'https://images.unsplash.com/photo-1607853202273-797f1c22a38e?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2027&q=80',
    url: 'https://www.playstation.com/en-us/ps5/',
    link: 'https://www.playstation.com',
    eventId: 'f6a7b8c9-d0e1-4f2a-3b4c-5d6e7f8a9b0c',
    createdBy: 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f',
    createdAt: '2023-07-01T00:00:00.000Z',
    updatedAt: '2023-07-01T00:00:00.000Z',
    priority: 'high',
    allowMultipleClaims: false,
    allowCollaborativeBuying: false,
    claims: []
  },
  {
    id: 'a3b4c5d6-e7f8-4a9b-0c1d-2e3f4a5b6c7d',
    name: 'Smart TV',
    description: '65" 4K Ultra HD Smart LED TV',
    price: 799.99,
    image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    url: 'https://www.example.com/smart-tv',
    link: 'https://www.example.com',
    eventId: 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d',
    createdBy: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-11-01T00:00:00.000Z',
    updatedAt: '2023-11-01T00:00:00.000Z',
    priority: 'medium',
    allowMultipleClaims: false,
    allowCollaborativeBuying: true,
    claims: [],
    contributions: []
  },
  {
    id: 'b4c5d6e7-f8a9-4b0c-1d2e-3f4a5b6c7d8e',
    name: 'Wireless Headphones',
    description: 'Noise Cancelling Wireless Bluetooth Headphones',
    price: 349.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    url: 'https://www.example.com/headphones',
    link: 'https://www.example.com',
    eventId: 'a7b8c9d0-e1f2-4a3b-4c5d-6e7f8a9b0c1d',
    createdBy: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    createdAt: '2023-11-01T00:00:00.000Z',
    updatedAt: '2023-11-01T00:00:00.000Z',
    priority: 'low',
    allowMultipleClaims: true,
    allowCollaborativeBuying: false,
    claims: [
      {
        userId: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
        claimedAt: '2023-11-15T00:00:00.000Z',
        purchased: true,
        purchasedAt: '2023-11-20T00:00:00.000Z',
        anonymous: true
      },
      {
        userId: 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f',
        claimedAt: '2023-11-16T00:00:00.000Z',
        purchased: false,
        anonymous: false
      }
    ],
    maxClaims: 3
  }
];

// Generate a new gift
export function generateGift(eventId: string, createdBy: string): Gift {
  const giftNames = [
    'Coffee Maker',
    'Blender',
    'Toaster Oven',
    'Air Fryer',
    'Robot Vacuum',
    'Smart Speaker',
    'Tablet',
    'Fitness Tracker',
    'Bluetooth Speaker',
    'Digital Camera'
  ];
  
  const descriptions = [
    'High-quality product with great reviews',
    'Perfect addition to any home',
    'Latest model with advanced features',
    'Energy efficient and easy to use',
    'Compact design with powerful performance'
  ];
  
  const images = [
    'https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2064&q=80',
    'https://images.unsplash.com/photo-1546868871-7041f2a55e12?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2064&q=80',
    'https://images.unsplash.com/photo-1585792180666-f7347c490ee2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2126&q=80',
    'https://images.unsplash.com/photo-1574269909862-7e1d70bb8078?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2069&q=80',
    'https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2067&q=80'
  ];
  
  const priorities = ['low', 'medium', 'high'] as const;
  
  const randomName = giftNames[Math.floor(Math.random() * giftNames.length)];
  const randomDescription = descriptions[Math.floor(Math.random() * descriptions.length)];
  const randomImage = images[Math.floor(Math.random() * images.length)];
  const randomPrice = Math.floor(Math.random() * 500) + 50;
  const randomPriority = priorities[Math.floor(Math.random() * priorities.length)];
  
  return {
    id: generateId(),
    name: randomName,
    description: randomDescription,
    price: randomPrice,
    image: randomImage,
    url: 'https://www.example.com/product',
    link: 'https://www.example.com',
    eventId,
    createdBy,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    priority: randomPriority,
    allowMultipleClaims: Math.random() > 0.7,
    allowCollaborativeBuying: Math.random() > 0.7,
    claims: [],
    contributions: []
  };
}

// Generate a new event
export function generateEvent(hostId: string): Event {
  const eventTypes = Object.values(EventType);
  const randomType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
  
  const locations = [
    'New York, NY',
    'Los Angeles, CA',
    'Chicago, IL',
    'Houston, TX',
    'Phoenix, AZ',
    'Philadelphia, PA',
    'San Antonio, TX',
    'San Diego, CA',
    'Dallas, TX',
    'San Jose, CA'
  ];
  
  const randomLocation = locations[Math.floor(Math.random() * locations.length)];
  
  // Generate a date between now and 1 year from now
  const now = new Date();
  const futureDate = new Date();
  futureDate.setFullYear(now.getFullYear() + 1);
  const randomDate = new Date(now.getTime() + Math.random() * (futureDate.getTime() - now.getTime()));
  
  const images = [
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2069&q=80',
    'https://images.unsplash.com/photo-1470753937643-efeb931202a9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80',
    'https://images.unsplash.com/photo-1496843916299-590492c751f4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80',
    'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80'
  ];
  
  const randomImage = images[Math.floor(Math.random() * images.length)];
  
  const id = generateId();
  const code = `${randomType.substring(0, 4).toUpperCase()}${Math.floor(Math.random() * 10000)}`;
  
  return {
    id,
    title: `${randomType} Event`,
    description: `A ${randomType.toLowerCase()} event hosted by user ${hostId}`,
    date: randomDate.toISOString(),
    location: randomLocation,
    coverImage: randomImage,
    hostId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isPrivate: Math.random() > 0.5,
    inviteCode: Math.random() > 0.5 ? code : undefined,
    type: randomType,
    code,
    passwordProtected: Math.random() > 0.7,
    password: Math.random() > 0.7 ? '1234' : undefined
  };
}
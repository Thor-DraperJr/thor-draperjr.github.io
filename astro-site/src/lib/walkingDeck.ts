import fs from 'node:fs';
import path from 'node:path';

export interface ImageSlot {
    id: string;
    label: string;
    src: string;
    alt: string;
    note: string;
    role: string;
    caption?: string;
    tilt?: number;
}

export interface NextSeatArcItem {
    label: string;
    value: string;
}

export interface NextSeatConfig {
    kicker: string;
    headline: string;
    summary: string;
    terminalNext: string;
    arc: NextSeatArcItem[];
}

const publicRoot = path.join(process.cwd(), 'public');
const postImageRoot = '/assets/images/posts/2026-05-01-walking-deck';

const imageExists = (src: string) => fs.existsSync(path.join(publicRoot, src.replace(/^\//, '')));

export const slotExists = (slot: ImageSlot) => imageExists(slot.src);

export const imageSlots: ImageSlot[] = [
    {
        id: 'portrait',
        label: 'Cover portrait',
        src: `${postImageRoot}/hero-portrait.webp`,
        alt: 'Thor Draper Jr portrait',
        role: 'First impression',
        note: 'Professional photo or favorite candid that feels like you.',
    },
    {
        id: 'charlotte',
        label: 'Panthers draft day',
        src: `${postImageRoot}/panthers-draft-day.JPG`,
        alt: 'Thor on Panthers draft day in Charlotte',
        role: 'Charlotte',
        note: 'Charlotte moment - draft day, uptown, or Belk Theater.',
        caption: 'Charlotte. Panthers, Hornets, and a Yankees.',
        tilt: -2.4,
    },
    {
        id: 'banff',
        label: 'Banff wedding',
        src: `${postImageRoot}/banff-wedding.webp`,
        alt: 'Thor and his wife in Banff',
        role: 'Family',
        note: 'The 7/11 story deserves a real visual anchor.',
        caption: 'Banff, 7/11.',
        tilt: 1.8,
    },
    {
        id: 'lloyd',
        label: 'Lloyd',
        src: `${postImageRoot}/lloyd.webp`,
        alt: 'Lloyd the dog',
        role: 'Home life',
        note: 'The personality photo. Let it be charming.',
        caption: 'Lloyd. Household charisma director.',
        tilt: -3.2,
    },
    {
        id: 'teacher',
        label: 'Teaching and tech',
        src: `${postImageRoot}/teaching-tech.webp`,
        alt: 'Teaching, technical work, or Microsoft community moment',
        role: 'Craft',
        note: 'Bootcamp teaching, Microsoft event, or technical community photo.',
        caption: 'Teaching cyber, the night job.',
        tilt: 2.6,
    },
    {
        id: 'gym',
        label: 'Gym ownership',
        src: `${postImageRoot}/gym-owner.jpg`,
        alt: 'Thor on the floor of the hometown gym he owned',
        role: 'Operator',
        note: 'The gym years - owner, operator, and coach.',
        caption: 'Gym owner. Operator, coach.',
        tilt: 5.2,
    },
];

export const nextSeat: NextSeatConfig = {
    kicker: 'The Next Seat',
    headline: 'Ready for the next high-bar challenge.',
    summary:
        "Both halves of my range are sharp right now: hands-on security engineering and enterprise selling. I am comfortable in ambiguity and shifting scope, and I want the next seat where both get put to work, whether that is a Forward Deployed Engineer role or a strategic security sales role.",
    terminalNext: 'FDE or strategic security sales. Wherever technical depth and deal execution meet.',
    arc: [
        { label: 'Now', value: 'Senior Security SE' },
        { label: 'Open to', value: 'FDE or Strategic Security Sales' },
        { label: 'Proof', value: '4 / 4 FY26 buckets · 22 certs · SANS B.P.S.' },
        { label: 'Built for', value: 'Ambiguity and shifting scope' },
    ],
};

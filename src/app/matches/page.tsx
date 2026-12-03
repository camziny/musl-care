import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Matches',
  description: 'Placeholder description for matches page',
};
import React from 'react';
import { Button } from '@/components/ui/Button';
import Image from 'next/image';

const MOCK_MATCHES = [
  {
    id: 1,
    name: "Sarah A.",
    experience: "5 years",
    languages: ["Arabic", "English"],
    availability: "Full-time",
    backgroundCheck: "Verified",
    rating: 4.8,
    matchScore: 95,
    specialties: ["Infant Care", "Special Needs"]
  },
];

export default function MatchesPage() {
  return (
    <div className="min-h-screen bg-muted/50">
      <div className="sticky top-16 z-30 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Image
                src="https://utfs.io/f/90ba1135-a67e-4dd6-9615-71bb5634ec07-hzt98r.jpeg"
                alt="AyaCare Logo"
                width={50}
                height={50}
                className="rounded-full"
              />
              <div>
                <h1 className="text-2xl font-bold text-foreground">Your Matches</h1>
                <p className="text-sm text-muted-foreground">Found {MOCK_MATCHES.length} potential caregivers</p>
              </div>
            </div>
            <Button variant="outline" className="text-sm">Refine Preferences</Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid gap-6">
          {MOCK_MATCHES.map((match) => (
            <div key={match.id} className="bg-white rounded-lg border p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-4">
                  <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center">
                    <span className="text-2xl">👤</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{match.name}</h3>
                    <p className="text-sm text-muted-foreground">{match.experience} experience</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-foreground">{match.matchScore}% Match</div>
                  <div className="text-sm text-muted-foreground">★ {match.rating}</div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Languages</h4>
                  <p className="text-foreground">{match.languages.join(", ")}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Availability</h4>
                  <p className="text-foreground">{match.availability}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Specialties</h4>
                  <p className="text-foreground">{match.specialties.join(", ")}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Background Check</h4>
                  <p className="text-foreground">{match.backgroundCheck}</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <Button>View Profile</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 
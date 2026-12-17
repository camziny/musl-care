import { ROUTES, signInUrl } from "@/lib/routes";
import { getJobListings } from "@/server/db/queries";
import Link from "next/link";
import { getSession } from "@/server/session";
import { MapPin, Calendar, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageContainer, PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { format } from "date-fns";
import dynamic from "next/dynamic";
const SafeImage = dynamic(() => import('@/components/ui/SafeImage'), { ssr: false });

interface JobBasicInfo {
  id: number;
  title: string;
  description: string;
  creator: string;
  creatorUserId: string;
  careSeekerId: number;
  metadata?: string | Record<string, any>;
}

interface EnhancedJob extends JobBasicInfo {
  careType: string | null;
  availabilityType: string | null;
  location: string;
  datePosted: Date;
  metadata: Record<string, any>;
  guardianImage: string | null;
  childrenImages: string[];
}

const getCareTypeImage = (careType: string | null): string => {
  if (!careType) return "/default-care-icon.svg";
  
  const careTypeLower = careType.toLowerCase();
  if (careTypeLower.includes("child")) return "/child-care-icon.svg";
  if (careTypeLower.includes("elder") || careTypeLower.includes("senior")) return "/elderly-care-icon.svg";
  if (careTypeLower.includes("both")) return "/family-care-icon.svg";
  
  return "/default-care-icon.svg";
};

const isValidImageUrl = (url: string): boolean => {
  if (!url || typeof url !== 'string' || url.trim() === '') return false;
  
  if (url.startsWith('data:image/')) return true;
  
  if (url.includes('utfs.io') || url.includes('uploadthing.com')) {
    return true;
  }
  
  const hasProtocol = url.startsWith('http://') || url.startsWith('https://');
  if (!hasProtocol) {
    url = `https:${url}`;
    if (!url.startsWith('https://')) {
      url = `https://${url}`;
    }
  }
  
  try {
    new URL(url);
  } catch {
    return false;
  }
  
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp', '.avif', '.bmp', '.ico'];
  const hasImageExtension = imageExtensions.some(ext => url.toLowerCase().endsWith(ext));
  
  if (hasImageExtension) return true;
  
  const commonImageHosts = [
    'utfs.io', 
    'uploadthing.com',
    'res.cloudinary.com', 
    'images.unsplash.com',
    'lh3.googleusercontent.com',
    'firebasestorage.googleapis.com',
    's3.amazonaws.com',
    'githubusercontent.com'
  ];
  
  return commonImageHosts.some(host => url.includes(host));
};

const hardcodedImages: Record<number, string> = {
  1: "https://utfs.io/f/abc123-example.jpg",
};

const getGuardianImage = (job: EnhancedJob): string => {
  try {
    const defaultImagePath = getCareTypeIcon(job.careType);
    
    if (job.guardianImage && typeof job.guardianImage === 'string') {
      const imageUrl = job.guardianImage.trim();
      
      if (isValidImageUrl(imageUrl)) {
        return imageUrl;
      }
    }
    
    if (job.metadata) {
      if (typeof job.metadata.guardianImage === 'string') {
        const imageUrl = job.metadata.guardianImage.trim();
        
        if (isValidImageUrl(imageUrl)) {
          return imageUrl;
        }
      } 
      
      else if (
        typeof job.metadata.guardianImage === 'object' && 
        job.metadata.guardianImage !== null
      ) {
        const possibleUrlProps = ['url', 'fileUrl', 'fileURL', 'href', 'src', 'path'];
        
        for (const prop of possibleUrlProps) {
          const url = job.metadata.guardianImage[prop];
          if (typeof url === 'string' && url.trim() !== '') {
            if (isValidImageUrl(url)) {
              return url;
            }
          }
        }
      }
      
      const imageUrlProps = [
        'guardianImageUrl', 
        'guardianImg', 
        'userImage', 
        'userImg', 
        'userAvatar',
        'image',
        'profileImage',
        'profilePicture'
      ];
      
      for (const prop of imageUrlProps) {
        if (typeof job.metadata[prop] === 'string') {
          const url = job.metadata[prop].trim();
          if (isValidImageUrl(url)) {
            return url;
          }
        } else if (
          typeof job.metadata[prop] === 'object' && 
          job.metadata[prop] !== null &&
          typeof job.metadata[prop].url === 'string'
        ) {
          const url = job.metadata[prop].url.trim();
          if (isValidImageUrl(url)) {
            return url;
          }
        }
      }
    }
    
    return defaultImagePath;
  } catch (error) {
    return getCareTypeIcon(job.careType);
  }
};

const getCareTypeIcon = (careType: string | null): string => {
  if (careType?.toLowerCase().includes('child')) {
    return "/child-care-icon.svg";
  } else if (careType?.toLowerCase().includes('elder') || careType?.toLowerCase().includes('senior')) {
    return "/elderly-care-icon.svg";
  } else {
    return "/default-care-icon.svg";
  }
};

export default async function JobList() {
  const [session, jobs] = await Promise.all([getSession(), getJobListings()]);
  const user = session?.user;

  const enhancedJobs = await Promise.all(jobs.map(async (job) => {
    try {
      let metadata: Record<string, any> = {};
      
      try {
        const typedJob = job as JobBasicInfo;
        if (typedJob.metadata && typeof typedJob.metadata === 'string' && typedJob.metadata.trim()) {
          metadata = JSON.parse(typedJob.metadata);
        } else if (typedJob.metadata && typeof typedJob.metadata === 'object') {
          metadata = typedJob.metadata as Record<string, any>;
        }
      } catch (e) {
      }
      
      const guardianImage = (job as any).guardianImage || null;
      const childrenImages = Array.isArray((job as any).childrenImages) ? (job as any).childrenImages : [];
      const careType = (job as any).careType || metadata?.careType || null;
      const availabilityType = (job as any).availabilityType || metadata?.availabilityType || null;
      const location = (job as any).location || metadata?.location || "Unknown location";
      
      const datePosted = (job as any).datePosted || new Date();
      
      let parsedGuardianImage = guardianImage;
      if (typeof guardianImage === 'string' && (guardianImage.startsWith('"') || guardianImage.startsWith('{'))) {
        try {
          const parsed = JSON.parse(guardianImage);
          if (typeof parsed === 'string') {
            parsedGuardianImage = parsed;
          } else if (typeof parsed === 'object' && parsed !== null && parsed.url) {
            parsedGuardianImage = parsed.url;
          }
        } catch (e) {
        }
      }
      
      const careTypeMatch = !careType ? job.description.match(/Care Type: ([^\\n]+)/) : null;
      const extractedCareType = careType || (careTypeMatch ? careTypeMatch[1].trim() : null);
      
      const availabilityMatch = !availabilityType ? job.description.match(/Availability: ([^\\n]+)/) : null;
      const extractedAvailability = availabilityType || (availabilityMatch ? availabilityMatch[1].trim() : null);
      
      const locationMatch = !location ? job.description.match(/Location: ([^\\n]+)/) : null;
      const extractedLocation = location || (locationMatch ? locationMatch[1].trim() : "Unknown location");
      
      return {
        ...job,
        careType: extractedCareType,
        availabilityType: extractedAvailability,
        location: extractedLocation,
        datePosted,
        guardianImage: parsedGuardianImage,
        childrenImages,
        metadata
      } as EnhancedJob;
    } catch (error) {
      console.error(`Error enhancing job ${job.id}:`, error);
      return {
        ...job,
        location: "Unknown location",
        datePosted: new Date(),
        metadata: {},
        careType: null,
        availabilityType: null,
        guardianImage: null,
        childrenImages: [],
      } as EnhancedJob;
    }
  }));

  return (
    <PageContainer className="max-w-4xl">
      <PageHeader
        title="Care Requests"
        description="Browse available care requests or post your own care needs to find the perfect caregiver match."
        actions={
          <Button asChild>
            <Link href={user ? ROUTES.findCare : signInUrl(ROUTES.findCare)}>Post a request</Link>
          </Button>
        }
      />

      {enhancedJobs.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {enhancedJobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.id}`} className="group flex items-center gap-4 p-4 transition-colors hover:bg-muted/50 sm:p-5">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-muted sm:h-14 sm:w-14">
                  <SafeImage
                    src={getGuardianImage(job)}
                    alt={job.careType || "Care"}
                    className="object-cover"
                    fallbackSrc={getCareTypeIcon(job.careType)}
                    fill
                    sizes="56px"
                    unoptimized={true}
                    priority={job.id < 3}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium underline-offset-4 group-hover:underline">{job.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {format(job.datePosted, "MMM d, yyyy")}
                    </span>
                  </div>
                  {(job.careType || job.availabilityType) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {job.careType && <Badge>{job.careType}</Badge>}
                      {job.availabilityType && <Badge>{job.availabilityType}</Badge>}
                    </div>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="No care requests yet"
          description="Be the first to post a care request"
          action={
            <Button asChild>
              <Link href={user ? ROUTES.findCare : signInUrl(ROUTES.findCare)}>
                {user ? "Post Your Care Request" : "Sign In to Post Care Requests"}
              </Link>
            </Button>
          }
        />
      )}
    </PageContainer>
  );
}

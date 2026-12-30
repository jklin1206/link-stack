import { VideoCard } from './VideoCard';

export default function Example() {
  return (
    <VideoCard
      title="Approve invoices from the queue"
      length="0:07"
      poster="/approve.jpg"
      video={{ file: '/approve.mp4' }}
    />
  );
}

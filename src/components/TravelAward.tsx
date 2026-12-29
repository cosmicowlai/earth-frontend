export type TravelBadge = {
  id: string;
  name: string;
  completedTripsRequired: number;
  description: string;
};

export function TravelAward({ badge }: { badge: { id: string } }) {
  return (
    <img
      className="travel-award"
      src={`${import.meta.env.BASE_URL}images/scout-badges/${badge.id}.webp`}
      alt=""
      width={384}
      height={384}
      draggable={false}
    />
  );
}

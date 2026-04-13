import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { MapPin, Clock } from 'lucide-react';
import { useStoreLocations } from '../stores/useStoreLocations';

const priceLabels: Record<number, string> = {
  1: '$',
  2: '$$',
  3: '$$$',
  4: '$$$$',
};

const typeLabels: Record<string, string> = {
  discount: 'Discount',
  standard: 'Grocery',
  premium: 'Premium',
  wholesale: 'Wholesale',
  specialty: 'Specialty',
};

export function StoresPage() {
  const stores = useStoreLocations((s) => s.stores);

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#8a7e6b]">
        {stores.length} stores near Palatine, IL
      </p>

      <div className="space-y-3">
        {stores.map((store) => (
          <Card key={store.id} hover className="cursor-pointer">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-[#3d3527] truncate">
                    {store.name}
                  </h3>
                  <Badge variant={store.priceLevel <= 2 ? 'primary' : 'default'}>
                    {priceLabels[store.priceLevel]}
                  </Badge>
                  <Badge>{typeLabels[store.type]}</Badge>
                </div>
                <p className="text-sm text-[#8a7e6b] flex items-center gap-1">
                  <MapPin size={14} />
                  {store.address}, {store.city}
                </p>
                <p className="text-sm text-[#a89878] flex items-center gap-1 mt-0.5">
                  <Clock size={14} />
                  {store.hours}
                </p>
              </div>
              <div className="text-right shrink-0 ml-3">
                <p className="text-sm font-medium text-[#3d3527]">
                  {store.distanceMiles} mi
                </p>
                <p className="text-xs text-[#a89878]">
                  ~{store.driveMinutes} min
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

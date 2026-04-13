import { Card } from '../components/ui/Card';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useStoreLocations } from '../stores/useStoreLocations';

const dietaryOptions = ['Organic', 'Gluten-Free', 'Vegan', 'Kosher', 'Dairy-Free', 'Nut-Free'];

export function SettingsPage() {
  const settings = useSettingsStore();
  const stores = useStoreLocations((s) => s.stores);

  // Deduplicate store names
  const uniqueStores = stores.filter(
    (s, i, arr) => arr.findIndex((x) => x.name === s.name) === i
  );

  return (
    <div className="space-y-6">
      {/* Preferred Stores */}
      <Card>
        <h3 className="font-semibold text-[#3d3527] mb-3">
          Preferred Stores
        </h3>
        <div className="flex flex-wrap gap-2">
          {uniqueStores.map((store) => {
            const isSelected = settings.preferredStoreIds.some((id) =>
              id.startsWith(store.id.split('-')[0])
            );
            return (
              <button
                key={store.id}
                onClick={() => settings.toggleStore(store.id)}
                className={`
                  px-3 py-1.5 text-sm font-medium transition-colors sketch-border-sm
                  ${
                    isSelected
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'paper-bg text-[#5a4e3c] border-sketch hover:border-sketch-dark'
                  }
                `}
              >
                {store.name}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Distance */}
      <Card>
        <h3 className="font-semibold text-[#3d3527] mb-3">
          Max Driving Distance
        </h3>
        <div className="flex items-center gap-4">
          <input
            type="range"
            min={1}
            max={25}
            value={settings.maxDrivingDistanceMiles}
            onChange={(e) =>
              settings.update({ maxDrivingDistanceMiles: Number(e.target.value) })
            }
            className="flex-1 accent-primary-600"
          />
          <span className="text-sm font-medium text-[#3d3527] w-16 text-right">
            {settings.maxDrivingDistanceMiles} miles
          </span>
        </div>
      </Card>

      {/* Max stores per trip */}
      <Card>
        <h3 className="font-semibold text-[#3d3527] mb-3">
          Max Stores Per Trip
        </h3>
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => settings.update({ maxStoresPerTrip: n })}
              className={`
                flex-1 py-2 text-sm font-medium transition-colors sketch-border-sm
                ${
                  settings.maxStoresPerTrip === n
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'paper-bg text-[#5a4e3c] border-sketch hover:border-sketch-dark'
                }
              `}
            >
              {n}
            </button>
          ))}
        </div>
      </Card>

      {/* Budget */}
      <Card>
        <h3 className="font-semibold text-[#3d3527] mb-3">
          Monthly Budget
        </h3>
        <div className="flex items-center gap-3">
          <span className="text-[#8a7e6b]">$</span>
          <input
            type="number"
            value={settings.monthlyBudget}
            onChange={(e) =>
              settings.update({ monthlyBudget: Number(e.target.value) })
            }
            className="flex-1 sketch-border paper-bg px-3 py-2 text-base text-[#3d3527] focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none font-[family-name:var(--font-sans)]"
          />
        </div>
        <label className="flex items-center gap-2 mt-3 text-sm text-[#5a4e3c]">
          <input
            type="checkbox"
            checked={settings.budgetAlertsEnabled}
            onChange={() =>
              settings.update({ budgetAlertsEnabled: !settings.budgetAlertsEnabled })
            }
            className="accent-primary-600 w-4 h-4"
          />
          Enable budget alerts
        </label>
      </Card>

      {/* Dietary Filters */}
      <Card>
        <h3 className="font-semibold text-[#3d3527] mb-3">
          Dietary Preferences
        </h3>
        <div className="flex flex-wrap gap-2">
          {dietaryOptions.map((filter) => {
            const isActive = settings.dietaryFilters.includes(filter);
            return (
              <button
                key={filter}
                onClick={() => settings.toggleDietaryFilter(filter)}
                className={`
                  px-3 py-1.5 text-sm font-medium transition-colors sketch-border-sm
                  ${
                    isActive
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'paper-bg text-[#5a4e3c] border-sketch hover:border-sketch-dark'
                  }
                `}
              >
                {filter}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

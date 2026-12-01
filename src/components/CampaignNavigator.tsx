import { useMemo } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useUiStore } from "@/stores";
import { cn } from "@/lib/utils";

export function CampaignNavigator() {
  const { campaigns, currentCampaign, setCurrentCampaign } = useApp();
  const { setCurrentCampaign: setStoreCurrentCampaign, setActiveCampaign } = useUiStore();

  const sortedCampaignYears = useMemo(() => {
    return Array.from(new Set(campaigns.map((c) => Number(c.year)).filter(Boolean))).sort(
      (a, b) => a - b
    );
  }, [campaigns]);

  const currentYearNum = Number(currentCampaign);
  const currentYearIndex = sortedCampaignYears.indexOf(currentYearNum);
  const prevCampaignYear =
    currentYearIndex > 0 ? sortedCampaignYears[currentYearIndex - 1] : null;
  const nextCampaignYear =
    currentYearIndex >= 0 && currentYearIndex < sortedCampaignYears.length - 1
      ? sortedCampaignYears[currentYearIndex + 1]
      : null;

  const handleSelectCampaign = (year: number) => {
    setCurrentCampaign(year);
    setStoreCurrentCampaign(year);
    const campaign = campaigns.find((c) => Number(c.year) === year);
    if (campaign) setActiveCampaign(campaign.id);
  };

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => prevCampaignYear && handleSelectCampaign(prevCampaignYear)}
        disabled={!prevCampaignYear}
        title="Campaña anterior"
        aria-label="Campaña anterior"
        className={cn(
          "p-1.5 rounded-lg transition-colors",
          prevCampaignYear
            ? "text-[#8c735d] dark:text-muted-foreground hover:text-primary hover:bg-muted/70 cursor-pointer"
            : "text-[#c2b6ab] cursor-not-allowed opacity-50"
        )}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="relative">
        <select
          value={currentYearNum}
          onChange={(e) => handleSelectCampaign(Number(e.target.value))}
          aria-label="Seleccionar campaña"
          className="appearance-none bg-card border border-stone-200 dark:border-border text-primary dark:text-foreground text-xs sm:text-sm font-medium rounded-xl px-3 py-1.5 pr-8 focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs cursor-pointer"
        >
          {sortedCampaignYears.length > 0 ? (
            sortedCampaignYears.map((year) => {
              const cObj = campaigns.find((c) => Number(c.year) === year);
              const label = cObj?.campaign_name
                ? cObj.campaign_name.toLowerCase().includes("campaña")
                  ? cObj.campaign_name
                  : `Campaña ${cObj.campaign_name}`
                : `Campaña ${year}`;
              return (
                <option key={year} value={year}>
                  {label}
                </option>
              );
            })
          ) : (
            <option value={currentYearNum}>Campaña {currentCampaign}</option>
          )}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-stone-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      <button
        type="button"
        onClick={() => nextCampaignYear && handleSelectCampaign(nextCampaignYear)}
        disabled={!nextCampaignYear}
        title="Siguiente campaña"
        aria-label="Siguiente campaña"
        className={cn(
          "p-1.5 rounded-lg transition-colors",
          nextCampaignYear
            ? "text-[#8c735d] dark:text-muted-foreground hover:text-primary hover:bg-muted/70 cursor-pointer"
            : "text-[#c2b6ab] cursor-not-allowed opacity-50"
        )}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

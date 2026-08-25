import { config } from "../../config";
import { MockTierOneReasoner } from "./MockTierOneReasoner";
import { TierOneReasoner } from "./TierOneReasoner.interface";

let instance: TierOneReasoner | null = null;

export function getTierOneReasoner(): TierOneReasoner {
  if (!instance) {
    switch (config.tier1ReasoningProvider) {
      case "mock":
        instance = new MockTierOneReasoner();
        break;
      default:
        throw new Error(
          `Tier-1 reasoning provider '${config.tier1ReasoningProvider}' is not wired yet - ` +
            "implement TierOneReasoner and register it in factory.ts"
        );
    }
  }
  return instance;
}

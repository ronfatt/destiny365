import {
  BriefcaseBusiness,
  Wallet,
  Heart,
  Leaf,
  Check,
  Plus,
} from "lucide-react";
import { labels, topics, type Areas, type Topic } from "../lib/outlook";
const icons = {
  career: BriefcaseBusiness,
  wealth: Wallet,
  love: Heart,
  health: Leaf,
};
export default function Outlook({
  areas,
  pick,
  selected,
  busy,
}: {
  areas: Areas;
  pick?: (key: Topic) => void;
  selected?: Topic;
  busy?: boolean;
}) {
  return (
    <div className="advice">
      {topics.map((k) => {
        const Icon = icons[k],
          item = areas[k];
        return (
          <div key={k} className={k}>
            <h3>
              <Icon />
              {labels[k]}
            </h3>
            <p>{item.insight}</p>
            <div className="doNow">
              <strong>
                {
                  {
                    career: "试一招",
                    wealth: "钱袋提醒",
                    love: "相处小招",
                    health: "照顾自己",
                  }[k]
                }
              </strong>
              {item.action}
            </div>
            {(pick || selected === k) && (
              <button
                disabled={busy || selected === k}
                onClick={() => pick?.(k)}
              >
                {selected === k ? (
                  <>
                    <Check />
                    已选为今日行动
                  </>
                ) : (
                  <>
                    <Plus />
                    选为今日行动
                  </>
                )}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

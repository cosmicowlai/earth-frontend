import { useRef, useState, type KeyboardEvent } from 'react';
import {
  destinationImage,
  destinationsBySeason,
  seasons,
} from './destinations';

type Props = { onChoose: (destination: string) => void };

export function SeasonalDestinations({ onChoose }: Props) {
  // Use the visitor's current month; the cards explain each destination's local season.
  const [selected, setSelected] = useState(
    () => [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][new Date().getMonth()]!,
  );
  const [expanded, setExpanded] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const season = seasons[selected]!;

  function navigateTabs(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = (index + 1) % seasons.length;
        break;
      case 'ArrowLeft':
        next = (index - 1 + seasons.length) % seasons.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = seasons.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setSelected(next);
    setExpanded(false);
    tabs.current[next]?.focus();
  }

  return (
    <section
      className="seasonal-destinations"
      aria-labelledby="seasonal-heading"
    >
      <div className="seasonal-header">
        <div>
          <p className="eyebrow">THE WORLD, A LITTLE CLOSER</p>
          <h2 id="seasonal-heading">A change of scenery.</h2>
        </div>
        <span className="curated-label">
          A little inspiration for your next chapter
        </span>
      </div>
      <div
        className="destination-tabs"
        role="tablist"
        aria-label="Travel seasons"
      >
        {seasons.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-controls={`panel-${item.id}`}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => {
              setSelected(index);
              setExpanded(false);
            }}
            onKeyDown={(event) => navigateTabs(event, index)}
          >
            <span className="season-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{item.name}</span>
            <small>{item.months}</small>
          </button>
        ))}
      </div>
      <p className="calendar-note">
        Northern Hemisphere travel windows. Each destination has its own local
        season.
      </p>
      {seasons.map((item, index) => (
        <div
          key={item.id}
          id={`panel-${item.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${item.id}`}
          hidden={selected !== index}
          tabIndex={0}
        >
          {selected === index && (
            <>
              <div className="collection-heading">
                <h3>{season.name} escapes</h3>
                <p>{season.description}</p>
              </div>
              <div className="destination-grid">
                {destinationsBySeason[item.id]
                  .slice(0, expanded ? undefined : 4)
                  .map((place) => (
                    <article className="destination-card" key={place.id}>
                      <div className="destination-photo">
                        <img
                          src={destinationImage(place.id)}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            const image = event.currentTarget;
                            image.onerror = null;
                            const fallback = place.id.startsWith('bali')
                              ? '/images/island-escape.jpg'
                              : '/images/alpine-lake.jpg';
                            if (!image.src.endsWith(fallback))
                              image.src = fallback;
                          }}
                          width="720"
                          height="640"
                        />
                        <span className="season-badge">{place.season}</span>
                      </div>
                      <div className="card-heading">
                        <h4>
                          {place.name}, {place.country}
                        </h4>
                        <span aria-hidden="true">↗</span>
                      </div>
                      <p className="card-region">
                        {place.region} · {item.months}
                      </p>
                      <details>
                        <summary>
                          Before you go <span aria-hidden="true">＋</span>
                        </summary>
                        <p>{place.description}</p>
                        <p>{place.note}</p>
                        <a
                          href={place.source}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {place.sourceLabel}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </details>
                      <button
                        className="choose-destination"
                        type="button"
                        onClick={() => onChoose(place.name)}
                      >
                        Explore {place.name}
                        <span aria-hidden="true"> →</span>
                      </button>
                    </article>
                  ))}
              </div>
              {destinationsBySeason[item.id].length > 4 && (
                <button
                  className="show-destinations trip-secondary"
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded
                    ? 'Show less'
                    : `Explore all ${destinationsBySeason[item.id].length} destinations`}{' '}
                  <span aria-hidden="true">↗</span>
                </button>
              )}
            </>
          )}
        </div>
      ))}
      <p className="seasonal-footnote">
        Seasonal inspiration, not live travel rankings. Photos are illustrative.
        Local conditions vary.
      </p>
    </section>
  );
}

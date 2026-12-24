export interface ManeuverGuidance {
  instruction: string;
  icon: string;
}

const MODIFIER_ICONS: Record<string, string> = {
  uturn: '🔁',
  'sharp right': '➡️',
  right: '➡️',
  'slight right': '↗️',
  straight: '⬆️',
  'slight left': '↖️',
  left: '⬅️',
  'sharp left': '⬅️'
};

const TYPE_ICONS: Record<string, string> = {
  depart: '🧭',
  arrive: '🏁',
  roundabout: '🔄',
  rotary: '🔄',
  'roundabout turn': '🔄',
  'exit roundabout': '🔄',
  'exit rotary': '🔄',
  merge: '🔀',
  fork: '🔀',
  'on ramp': '↗️',
  'off ramp': '↘️'
};

function iconFor(type: string, modifier: string | null): string {
  if (type === 'turn' || type === 'end of road' || type === 'continue' || type === 'new name') {
    return (modifier && MODIFIER_ICONS[modifier]) || '⬆️';
  }
  return TYPE_ICONS[type] || (modifier && MODIFIER_ICONS[modifier]) || '⬆️';
}

function street(name: string): string {
  const trimmed = name.trim();
  return trimmed ? ` onto ${trimmed}` : '';
}

function onStreet(name: string): string {
  const trimmed = name.trim();
  return trimmed ? ` on ${trimmed}` : '';
}

function modifierText(modifier: string | null): string {
  if (!modifier || modifier === 'straight') {
    return '';
  }
  return modifier;
}

export function maneuverGuidance(
  type: string,
  modifier: string | null,
  name: string
): ManeuverGuidance {
  const icon = iconFor(type, modifier);
  const mod = modifierText(modifier);

  switch (type) {
    case 'depart':
      return {
        instruction: mod ? `Head ${mod}${onStreet(name)}` : `Head out${onStreet(name)}`,
        icon
      };
    case 'arrive':
      return { instruction: 'Arrive at your destination', icon };
    case 'turn':
    case 'end of road': {
      const action = type === 'end of road' ? 'Turn at the end of the road' : 'Turn';
      if (!mod) {
        return { instruction: `Continue${street(name)}`, icon };
      }
      const verb = mod === 'uturn' ? 'Make a U-turn' : `${action} ${mod}`;
      return { instruction: `${verb}${street(name)}`, icon };
    }
    case 'new name':
    case 'continue':
      return { instruction: `Continue${street(name)}`, icon };
    case 'merge':
      return { instruction: `Merge${mod ? ` ${mod}` : ''}${street(name)}`, icon };
    case 'on ramp':
      return { instruction: `Take the ramp${street(name)}`, icon };
    case 'off ramp':
      return { instruction: `Take the exit${street(name)}`, icon };
    case 'fork':
      return {
        instruction: `Keep ${mod || 'straight'} at the fork${street(name)}`,
        icon
      };
    case 'roundabout':
    case 'rotary':
      return { instruction: `At the ${type}, take the exit${street(name)}`, icon };
    case 'roundabout turn':
      return {
        instruction: `At the roundabout, turn ${mod || 'straight'}${street(name)}`,
        icon
      };
    case 'exit roundabout':
    case 'exit rotary':
      return { instruction: `Exit the roundabout${street(name)}`, icon };
    default:
      return {
        instruction: mod ? `${type} ${mod}${street(name)}` : `Continue${street(name)}`,
        icon
      };
  }
}

export function formatManeuverDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return '';
  }
  if (meters < 10) {
    return 'now';
  }
  if (meters < 1000) {
    const rounded = Math.round(meters / 10) * 10;
    return `in ${rounded} m`;
  }
  const km = meters / 1000;
  if (km < 10) {
    return `in ${km.toFixed(1)} km`;
  }
  return `in ${Math.round(km)} km`;
}

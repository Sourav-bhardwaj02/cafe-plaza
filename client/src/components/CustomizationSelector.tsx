import React from 'react';
import { Check } from 'lucide-react';
import { formatINR } from '../lib/format';
import type { CustomizationGroup } from '../types';

export const CustomizationSelector: React.FC<{
  groups: CustomizationGroup[];
  selections: Record<string, string[]>;
  onChange: (groupId: string, nextIds: string[]) => void;
}> = ({ groups, selections, onChange }) => {
  const toggleOption = (group: CustomizationGroup, optionId: string) => {
    const current = selections[group.id] || [];
    if (group.maxSelect === 1) {
      if (current.includes(optionId) && !group.isRequired && group.minSelect === 0) {
        onChange(group.id, []);
      } else {
        onChange(group.id, [optionId]);
      }
      return;
    }
    if (current.includes(optionId)) {
      onChange(
        group.id,
        current.filter((id) => id !== optionId),
      );
    } else if (current.length < group.maxSelect) {
      onChange(group.id, [...current, optionId]);
    }
  };

  return (
    <div className="space-y-5">
      {groups.map((group) => {
        const picked = selections[group.id] || [];
        return (
          <div key={group.id} className="rounded-2xl border border-cream/10 bg-coffee/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-warmwhite">{group.name}</h4>
                {group.description && (
                  <p className="text-[11px] text-mutedgrey">{group.description}</p>
                )}
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  group.isRequired
                    ? 'bg-caramel/20 text-caramel'
                    : 'border border-cream/15 text-mutedgrey'
                }`}
              >
                {group.isRequired ? 'Required' : `Optional · up to ${group.maxSelect}`}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {group.options.map((opt) => {
                const selected = picked.includes(opt.id);
                const disabled = opt.isAvailable === false;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleOption(group, opt.id)}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                      selected
                        ? 'border-caramel bg-caramel/15 text-warmwhite'
                        : 'border-cream/15 bg-espresso/40 text-cream/80 hover:border-cream/30'
                    } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded border ${
                          group.maxSelect === 1 ? 'rounded-full' : 'rounded'
                        } ${selected ? 'border-caramel bg-caramel text-coffee' : 'border-cream/30'}`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <span>{opt.name}</span>
                    </span>
                    <span className="text-xs font-medium text-caramel">
                      {opt.price > 0 ? `+${formatINR(opt.price)}` : 'Included'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

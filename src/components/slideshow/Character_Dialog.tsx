"use client";

import { get_art_url } from "@/components/slideshow/pictures/animal_art";
import { PALETTE } from "@/components/slideshow/pictures/palette";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReturn_Focus } from "@/hooks/useReturn_Focus";
import { t } from "@/i18n/texts";
import { Character_Id, get_character_copy } from "@/stores/story/characters";
import { Story_Stats } from "@/stores/story/story_types";
import { useData_store } from "@/stores/useData_store";

type Character_Dialog_Props = {
  is_open: boolean;
  characters: Character_Id[];
  character: Character_Id;
  stats: Story_Stats;
  on_close: () => void;
};

export function Character_Dialog({ is_open, characters, character, stats, on_close }: Character_Dialog_Props) {
  const pick_character = useData_store((state) => state.pick_character);
  const return_focus = useReturn_Focus();

  const handle_pick = (id: Character_Id) => {
    pick_character(id);
    on_close();
  };

  return (
    <Dialog
      open={is_open}
      onOpenChange={(open) => !open && on_close()}
    >
      <DialogContent
        {...return_focus}
        overlayClassName="z-[70]"
        className="z-[70] max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <DialogHeader className="pe-8 text-start">
          <DialogTitle>{t("cards.animal_title")}</DialogTitle>
          <DialogDescription>{t("cards.animal_text")}</DialogDescription>
        </DialogHeader>
        <ul className="grid gap-3">
          {characters.map((id) => {
            const { name, fact } = get_character_copy(id, stats, "you");
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === character}
                  onClick={() => handle_pick(id)}
                  className="flex w-full cursor-pointer items-center gap-4 rounded-xl border-2 border-border p-3 text-start outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-pressed:border-black aria-pressed:bg-[#DDF7E6]"
                >
                  <img
                    src={get_art_url(id)}
                    alt=""
                    className="size-18 shrink-0 rounded-full border-2"
                    style={{ borderColor: PALETTE.ink, backgroundColor: PALETTE.paper }}
                  />
                  <span className="grid gap-0.5">
                    <span className="text-lg font-bold">{name}</span>
                    <span className="text-sm">{fact}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

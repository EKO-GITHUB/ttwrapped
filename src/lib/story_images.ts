import { CHARACTERS, get_art_url } from "@/stores/story/characters";

/** Every image the story can show. Which ones it needs is only known once there is an export. */
export const STORY_IMAGES = Object.values(CHARACTERS).map(({ art }) => get_art_url(art));

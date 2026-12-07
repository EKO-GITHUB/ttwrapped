import { CHARACTERS, Character_Id, get_art_url } from "@/stores/story/characters";

/** Every image the story can show. Which ones it needs is only known once there is an export. */
export const STORY_IMAGES = (Object.keys(CHARACTERS) as Character_Id[]).map(get_art_url);

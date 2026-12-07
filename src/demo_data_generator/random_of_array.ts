import { faker } from "@faker-js/faker/locale/en";

export function random_of_array(array: [string, ...string[]]): string {
  return faker.helpers.arrayElement(array);
}

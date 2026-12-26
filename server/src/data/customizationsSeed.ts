export interface CustomizationOptionRecord {
  id: string;
  name: string;
  price: number;
  isDefault?: boolean;
  isAvailable?: boolean;
}

export interface CustomizationGroupRecord {
  id: string;
  name: string;
  description?: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  isActive: boolean;
  options: CustomizationOptionRecord[];
}

export interface SelectedCustomizationRecord {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  price: number;
}

export const defaultCustomizationGroups: CustomizationGroupRecord[] = [
  // Burger Customization Groups
  {
    id: 'cg_burger_patty',
    name: 'Patty',
    description: 'Choose your signature seared patty',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_patty_veg', name: 'Veg', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_patty_paneer', name: 'Paneer', price: 45, isAvailable: true },
      { id: 'opt_patty_chicken', name: 'Chicken', price: 75, isAvailable: true },
    ],
  },
  {
    id: 'cg_burger_cheese',
    name: 'Cheese',
    description: 'Add melted aged cheddar',
    isRequired: false,
    minSelect: 0,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_cheese_reg', name: 'Regular', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_cheese_extra', name: 'Extra', price: 50, isAvailable: true },
    ],
  },
  {
    id: 'cg_burger_sauces',
    name: 'Sauces',
    description: 'Select up to 2 house sauces',
    isRequired: false,
    minSelect: 0,
    maxSelect: 2,
    isActive: true,
    options: [
      { id: 'opt_sauce_mayo', name: 'Mayo', price: 0, isAvailable: true },
      { id: 'opt_sauce_peri', name: 'Peri Peri', price: 25, isAvailable: true },
      { id: 'opt_sauce_tandoori', name: 'Tandoori', price: 25, isAvailable: true },
    ],
  },
  {
    id: 'cg_burger_toppings',
    name: 'Toppings',
    description: 'Fresh crunch — pick up to 3',
    isRequired: false,
    minSelect: 0,
    maxSelect: 3,
    isActive: true,
    options: [
      { id: 'opt_top_onion', name: 'Onion', price: 0, isAvailable: true },
      { id: 'opt_top_tomato', name: 'Tomato', price: 0, isAvailable: true },
      { id: 'opt_top_jalapeno', name: 'Jalapeno', price: 30, isAvailable: true },
    ],
  },
  {
    id: 'cg_burger_size',
    name: 'Size',
    description: 'Choose burger size',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_bsize_reg', name: 'Regular', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_bsize_lg', name: 'Large', price: 90, isAvailable: true },
    ],
  },

  // Coffee Customization Groups
  {
    id: 'cg_coffee_size',
    name: 'Size',
    description: 'Select your cup size',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_csize_sm', name: 'Small', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_csize_md', name: 'Medium', price: 40, isAvailable: true },
      { id: 'opt_csize_lg', name: 'Large', price: 80, isAvailable: true },
    ],
  },
  {
    id: 'cg_coffee_milk',
    name: 'Milk',
    description: 'Pick your preferred milk base',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_milk_reg', name: 'Regular', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_milk_almond', name: 'Almond', price: 50, isAvailable: true },
      { id: 'opt_milk_oat', name: 'Oat', price: 55, isAvailable: true },
    ],
  },
  {
    id: 'cg_coffee_sugar',
    name: 'Sugar',
    description: 'Choose sweetness preference',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_sugar_normal', name: 'Normal', price: 0, isDefault: true, isAvailable: true },
      { id: 'opt_sugar_less', name: 'Less', price: 0, isAvailable: true },
      { id: 'opt_sugar_no', name: 'No Sugar', price: 0, isAvailable: true },
    ],
  },
  {
    id: 'cg_coffee_shot',
    name: 'Extra Espresso Shot',
    description: 'Add a bolder single-origin kick',
    isRequired: false,
    minSelect: 0,
    maxSelect: 1,
    isActive: true,
    options: [
      { id: 'opt_extra_shot', name: 'Extra Espresso Shot', price: 70, isAvailable: true },
    ],
  },
  {
    id: 'cg_coffee_flavours',
    name: 'Flavours',
    description: 'Optional syrup notes (up to 2)',
    isRequired: false,
    minSelect: 0,
    maxSelect: 2,
    isActive: true,
    options: [
      { id: 'opt_flav_vanilla', name: 'Vanilla', price: 35, isAvailable: true },
      { id: 'opt_flav_caramel', name: 'Caramel', price: 40, isAvailable: true },
      { id: 'opt_flav_hazelnut', name: 'Hazelnut', price: 45, isAvailable: true },
    ],
  },
];

export const getDefaultGroupIdsForCategory = (categorySlug: string): string[] => {
  if (categorySlug === 'coffee-beverages') {
    return ['cg_coffee_size', 'cg_coffee_milk', 'cg_coffee_sugar', 'cg_coffee_shot', 'cg_coffee_flavours'];
  }
  if (categorySlug === 'burgers') {
    return ['cg_burger_patty', 'cg_burger_cheese', 'cg_burger_sauces', 'cg_burger_toppings', 'cg_burger_size'];
  }
  if (categorySlug === 'sandwiches') {
    return ['cg_burger_cheese', 'cg_burger_sauces', 'cg_burger_toppings'];
  }
  if (categorySlug === 'pizza' || categorySlug === 'pasta') {
    return ['cg_burger_cheese', 'cg_burger_toppings'];
  }
  // Shakes, snacks, desserts stay simple/optional or off by default unless admin attaches
  return [];
};

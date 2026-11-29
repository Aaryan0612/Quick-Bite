import { TestBed } from '@angular/core/testing';
import { FoodImageService } from './food-image.service';
import { MenuItem } from '../models';

describe('FoodImageService', () => {
  let service: FoodImageService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FoodImageService);
  });

  it('maps seeded and extended menu dishes to dedicated local WebP photographs', () => {
    expect(service.forDish('Classic Burger', 'Burgers').src).toBe('assets/food/classic-burger.webp');
    expect(service.forDish('Double Smash Burger', 'Burgers').src).toBe('assets/food/double-smash-burger.webp');
    expect(service.forDish('Paneer Burger', 'Burgers').src).toBe('assets/food/paneer-burger.webp');
    expect(service.forDish('Crispy Chicken Burger', 'Burgers').src).toBe('assets/food/crispy-chicken-burger.webp');
    expect(service.forDish('Veggie Crunch Burger', 'Burgers').src).toBe('assets/food/veggie-crunch-burger.webp');
    expect(service.forDish('Masala Fries', 'Sides').src).toBe('assets/food/masala-fries.webp');
    expect(service.forDish('Loaded Cheese Fries', 'Sides').src).toBe('assets/food/loaded-cheese-fries.webp');
    expect(service.forDish('Lime Soda', 'Drinks').src).toBe('assets/food/fresh-lime-soda.webp');
  });

  it('identifies veg-friendly items cleanly without hardcoding catalog IDs', () => {
    const paneer: MenuItem = {
      id: 2,
      categoryId: 1,
      categoryName: 'Burgers',
      itemName: 'Paneer Burger',
      description: 'Crispy cottage cheese patty',
      price: 160,
      stockQuantity: 10,
      available: true
    };
    const chicken: MenuItem = {
      id: 99,
      categoryId: 1,
      categoryName: 'Burgers',
      itemName: 'Crispy Chicken Burger',
      description: 'Fried chicken fillet',
      price: 180,
      stockQuantity: 10,
      available: true
    };

    expect(service.isVegFriendly(paneer)).toBe(true);
    expect(service.isVegFriendly(chicken)).toBe(false);
  });
});

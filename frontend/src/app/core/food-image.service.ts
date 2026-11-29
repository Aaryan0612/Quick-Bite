import { Injectable } from '@angular/core';
import { MenuItem } from '../models';

export interface FoodPhotoAsset {
  slug: string;
  src: string;
  alt: string;
}

const FALLBACK_PHOTO = 'assets/food/classic-burger.webp';

@Injectable({ providedIn: 'root' })
export class FoodImageService {
  readonly heroImage: FoodPhotoAsset = {
    slug: 'hero-burger-fries-lime',
    src: 'assets/food/hero-burger-fries-lime.webp',
    alt: 'QuickBite spread with double smashed cheddar burger, spiced masala fries in a wire basket, and chilled fresh lime soda'
  };

  readonly storyFriendsImage: FoodPhotoAsset = {
    slug: 'story-friends-sharing-food',
    src: 'assets/food/story-friends-sharing-food.webp',
    alt: 'Freshly grilled double smash burger, crisp masala fries and iced lime soda served in warm sunlight at QuickBite Kitchen'
  };

  readonly storySpreadImage: FoodPhotoAsset = {
    slug: 'story-kitchen-spread',
    src: 'assets/food/story-kitchen-spread.webp',
    alt: 'Overhead kitchen counter spread of a toasted brioche burger, spiced masala fries, and iced citrus lime soda'
  };

  readonly fallbackSrc = FALLBACK_PHOTO;

  forDish(itemName: string, categoryName = ''): FoodPhotoAsset {
    const key = `${itemName} ${categoryName}`.toLowerCase();

    if (key.includes('double') && key.includes('smash')) {
      return {
        slug: 'double-smash-burger',
        src: 'assets/food/double-smash-burger.webp',
        alt: `${itemName} — double seared patties with melted cheddar, caramelized onions and pickles on brioche`
      };
    }

    if (key.includes('crispy') && key.includes('chicken')) {
      return {
        slug: 'crispy-chicken-burger',
        src: 'assets/food/crispy-chicken-burger.webp',
        alt: `${itemName} — crunchy golden fried chicken fillet with slaw, pickles and smoky tomato-chilli mayo`
      };
    }

    if (key.includes('veggie') && key.includes('crunch')) {
      return {
        slug: 'veggie-crunch-burger',
        src: 'assets/food/veggie-crunch-burger.webp',
        alt: `${itemName} — herb-crusted vegetable patty with crisp greens, tomato and pickled shallots`
      };
    }

    if (key.includes('paneer')) {
      return {
        slug: 'paneer-burger',
        src: 'assets/food/paneer-burger.webp',
        alt: `${itemName} — crispy spiced paneer patty with slaw, pickled red onions and smoky sauce on sesame brioche`
      };
    }

    if (key.includes('classic') || key.includes('burger')) {
      return {
        slug: 'classic-burger',
        src: 'assets/food/classic-burger.webp',
        alt: `${itemName} — seared patty with melted cheddar, crisp lettuce, ripe tomato and house sauce`
      };
    }

    if (key.includes('loaded') && key.includes('cheese')) {
      return {
        slug: 'loaded-cheese-fries',
        src: 'assets/food/loaded-cheese-fries.webp',
        alt: `${itemName} — golden fries topped with melted cheddar cheese sauce, jalapeños and scallions`
      };
    }

    if (key.includes('peri') || key.includes('wedge')) {
      return {
        slug: 'peri-peri-wedges',
        src: 'assets/food/masala-fries.webp',
        alt: `${itemName} — crisp spiced potato wedges served with house dipping sauce`
      };
    }

    if (key.includes('onion') && key.includes('ring')) {
      return {
        slug: 'crispy-onion-rings',
        src: 'assets/food/loaded-cheese-fries.webp',
        alt: `${itemName} — crispy golden side served with house dip`
      };
    }

    if (key.includes('fries') || key.includes('masala') || key.includes('side') || key.includes('snack')) {
      return {
        slug: 'masala-fries',
        src: 'assets/food/masala-fries.webp',
        alt: `${itemName} — crispy hand-cut fries tossed in house chilli-masala seasoning with spiced dip`
      };
    }

    if (
      key.includes('lime') ||
      key.includes('soda') ||
      key.includes('mint') ||
      key.includes('cooler') ||
      key.includes('coffee') ||
      key.includes('shake') ||
      key.includes('drink') ||
      key.includes('beverage')
    ) {
      return {
        slug: 'fresh-lime-soda',
        src: 'assets/food/fresh-lime-soda.webp',
        alt: `${itemName} — chilled sparkling house beverage served over ice with fresh citrus and mint`
      };
    }

    return {
      slug: 'classic-burger',
      src: FALLBACK_PHOTO,
      alt: `${itemName} — freshly prepared dish from QuickBite Kitchen`
    };
  }

  forCategory(categoryName: string): FoodPhotoAsset {
    const key = categoryName.toLowerCase();
    if (key.includes('burger')) {
      return {
        slug: 'double-smash-burger',
        src: 'assets/food/double-smash-burger.webp',
        alt: `${categoryName} — freshly grilled burgers`
      };
    }
    if (key.includes('side') || key.includes('fries') || key.includes('snack')) {
      return {
        slug: 'masala-fries',
        src: 'assets/food/masala-fries.webp',
        alt: `${categoryName} — crisp golden fries and sides`
      };
    }
    if (key.includes('drink') || key.includes('beverage') || key.includes('soda')) {
      return {
        slug: 'fresh-lime-soda',
        src: 'assets/food/fresh-lime-soda.webp',
        alt: `${categoryName} — chilled sparkling drinks`
      };
    }
    return this.storySpreadImage;
  }

  isVegFriendly(item: MenuItem): boolean {
    const text = `${item.itemName} ${item.categoryName} ${item.description ?? ''}`.toLowerCase();
    if (
      text.includes('chicken') ||
      text.includes('beef') ||
      text.includes('mutton') ||
      text.includes('fish') ||
      text.includes('pork') ||
      text.includes('egg')
    ) {
      return false;
    }
    return (
      text.includes('paneer') ||
      text.includes('veg') ||
      text.includes('fries') ||
      text.includes('wedges') ||
      text.includes('onion') ||
      text.includes('soda') ||
      text.includes('lime') ||
      text.includes('cooler') ||
      text.includes('coffee') ||
      text.includes('shake') ||
      text.includes('drink') ||
      text.includes('side')
    );
  }
}

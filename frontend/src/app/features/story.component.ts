import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Restaurant } from '../models';
import { MenuApiService } from '../core/api.services';
import { FoodImageService } from '../core/food-image.service';
import { FoodPhotoComponent } from '../shared/food-photo.component';
import { IconComponent } from '../shared/icon.component';

@Component({
  standalone: true,
  imports: [CommonModule, RouterLink, FoodPhotoComponent, IconComponent],
  template: `
    <article class="story-shell">
      <section class="story-hero-band">
        <div class="story-hero-copy">
          <h1 class="display-hero">
            One kitchen.<br />
            <em class="display-italic">Honest craft.</em>
          </h1>
          <p class="story-lead">
            {{ restaurant()?.name || 'QuickBite Kitchen' }} focuses on a tight menu of seared burgers, crisp spiced sides and bright cold drinks cooked when you order.
          </p>
        </div>
        <div class="story-hero-media">
          <qb-food-photo
            [srcOverride]="foodImages.storyFriendsImage.src"
            [altOverride]="foodImages.storyFriendsImage.alt"
            ratio="4/3"
            [priority]="true"
          />
        </div>
      </section>

      <section class="story-tomato-band">
        <div class="story-tomato-inner">
          <h2 class="story-serif-light">Why one dedicated kitchen?</h2>
          <p>
            Instead of juggling dozens of storefronts or pre-packed trays, every order on QuickBite goes directly to one pass — confirmed by our kitchen team, prepared fresh, and handed off cleanly for delivery.
          </p>
        </div>
      </section>

      <section class="story-grid-band">
        <div class="story-grid-photo">
          <qb-food-photo
            [srcOverride]="foodImages.storySpreadImage.src"
            [altOverride]="foodImages.storySpreadImage.alt"
            ratio="4/3"
          />
        </div>
        <div class="story-pillars">
          <div class="story-pillar">
            <h3>Made to order</h3>
            <p>Each burger patty is seared and dressed after payment verification — never sitting under heat lamps.</p>
          </div>
          <div class="story-pillar">
            <h3>Live stock &amp; transparent pricing</h3>
            <p>Menu availability and INR pricing come directly from our kitchen catalog and are re-verified on checkout.</p>
          </div>
          <div class="story-pillar">
            <h3>Step-by-step tracking</h3>
            <p>Follow your order cleanly from PLACED to CONFIRMED, PREPARING, READY_FOR_PICKUP, DISPATCHED and DELIVERED.</p>
          </div>
        </div>
      </section>

      <section class="story-butter-band">
        <div>
          <h2>Hungry yet?</h2>
          <p *ngIf="restaurant()?.contact">Questions for the kitchen? Reach us at {{ restaurant()?.contact }}.</p>
        </div>
        <a class="button button-ink" routerLink="/menu">
          Explore the menu <qb-icon name="arrow-right" [size]="16" />
        </a>
      </section>
    </article>
  `
})
export class StoryComponent implements OnInit {
  readonly restaurant = signal<Restaurant | null>(null);

  constructor(
    private readonly menuApi: MenuApiService,
    readonly foodImages: FoodImageService
  ) {}

  ngOnInit(): void {
    this.menuApi.restaurant().subscribe({
      next: value => this.restaurant.set(value),
      error: () => {}
    });
  }
}

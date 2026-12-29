import type { Logging } from 'homebridge';

import type { AccessoryManager } from './accessoryManager.js';

interface HomeAssistantStateChangedEvent {
  event?: {
    data?: {
      entity_id?: string;
      new_state?: {
        state?: string;
        attributes?: {
          unit_of_measurement?: unknown;
        };
      } | null;
    };
  };
}

export class EventManager {
  constructor(
    private readonly accessoryManager:
      AccessoryManager,
    private readonly log: Logging,
  ) { }

  public handleEvent(
    event: unknown,
  ): void {
    const message =
      event as HomeAssistantStateChangedEvent;

    const entityId =
      message.event?.data
        ?.entity_id;

    const rawState =
      message.event?.data
        ?.new_state?.state;

    if (
      !entityId ||
      rawState === undefined
    ) {
      return;
    }

    if (
      rawState === 'unavailable' ||
      rawState === 'unknown'
    ) {
      const updated =
        this.accessoryManager
          .updateAvailability(
            entityId,
            false,
          );

      if (!updated) {
        return;
      }

      this.log.debug(
        `Entité indisponible : ${entityId}`,
      );

      return;
    }

    const unit =
      message.event?.data
        ?.new_state?.attributes
        ?.unit_of_measurement;

    const value =
      Number(rawState);

    if (!Number.isFinite(value)) {
      this.log.debug(
        `État ignoré pour ${entityId} : ${rawState}`,
      );

      return;
    }

    this.accessoryManager
      .updateAvailability(
        entityId,
        true,
      );


    const updated =
      this.accessoryManager
        .updateEntity(
          entityId,
          value,
          unit,
        );

    if (!updated) {
      return;
    }

    this.log.debug(
      'Mise à jour temps réel : ' +
      `${entityId} = ${value}`,
    );

  }
}
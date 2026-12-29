import {
  usePublication,
  useSavePublication,
} from '../community/use-publication';
import { WomenOnlyChoice } from '../../components/WomenOnlyChoice';
import { CityInput } from '../../components/CityInput';
import { useInlineValidation } from '../../components/useInlineValidation';
import { DateField } from '../search/DateField';
import { Select } from '../../components/Select';
import { useEffect, useState, type SubmitEvent } from 'react';
import { OptionalTripSection } from './OptionalTripSection';
import { Icon } from '../../components/Icon';
import { travelTags, tagIcon, tagsForTrip } from './presentation';
import { useAccountSettings } from '../community/settings';
import { useAuth } from '../community/auth-context';
import { PhotoUploader } from '../../components/PhotoUploader';
import {
  accommodations,
  createTrip,
  changeTrip,
  currencies,
  errorMessage,
  styles,
  type Trip,
  type TripInput,
} from './api';

type Props = {
  trip?: Trip;
  onCreated: (trip: Trip) => void;
  onCancel: () => void;
  onBusyChange?: (busy: boolean) => void;
};
const textFields = [
  {
    name: 'title',
    label: 'Trip title',
    placeholder: 'A week of temples and food in Kyoto',
    min: 5,
    max: 100,
  },
  {
    name: 'location',
    label: 'Traveling to',
    placeholder: 'Kyoto, Japan',
    min: 2,
    max: 100,
  },
  {
    name: 'origin',
    label: 'Traveling from',
    placeholder: 'Your departure city and country',
    min: 2,
    max: 100,
  },
  {
    name: 'meetingPoint',
    optional: true,
    label: 'Meeting point',
    placeholder: 'A public landmark or station',
    min: 2,
    max: 160,
  },
  {
    name: 'transport',
    optional: true,
    label: 'Transport plan',
    placeholder: 'Trains and local buses; flights booked separately',
    min: 2,
    max: 200,
  },
  {
    name: 'languages',
    optional: true,
    label: 'Group languages',
    placeholder: 'English, Japanese',
    min: 2,
    max: 100,
  },
];
const longFields = [
  {
    name: 'description',
    label: 'About the trip',
    placeholder: 'Tell fellow travelers what makes this trip special.',
    min: 20,
    max: 2000,
    required: false,
  },
  {
    name: 'itinerary',
    label: 'Itinerary / daily plan',
    placeholder: 'Day 1: meet and explore…',
    min: 10,
    max: 3000,
    required: false,
  },
  {
    name: 'included',
    label: 'Budget includes',
    placeholder: 'Accommodation, local transport, activities…',
    min: 0,
    max: 1000,
    required: false,
  },
  {
    name: 'excluded',
    label: 'Budget excludes',
    placeholder: 'International flights, insurance, meals…',
    min: 0,
    max: 1000,
    required: false,
  },
  {
    name: 'requirements',
    label: 'Other details',
    placeholder:
      'Fitness level, accessibility, dietary arrangements, cancellation plans…',
    min: 0,
    max: 1000,
    required: false,
  },
];

export function TripForm({ trip, onCreated, onCancel, onBusyChange }: Props) {
  const { user } = useAuth();
  const publication = usePublication(user?.id, 'trip-' + (trip?.id ?? 'new'));
  const { draft: saved, form } = publication;
  const fields = saved?.fields;
  const validation = useInlineValidation();
  const preferences = useAccountSettings();
  const [womenOnly, setWomenOnly] = useState(
    saved?.womenOnly ?? trip?.womenOnly ?? false,
  );
  const [budget, setBudget] = useState(
    fields?.budget ?? (trip?.budget == null ? '' : String(trip.budget)),
  );
  const [tags, setTags] = useState<string[]>(
    saved?.tags ??
      (trip
        ? travelTags.filter((tag) =>
            (trip.tags?.length ? trip.tags : tagsForTrip(trip)).includes(tag),
          )
        : []),
  );
  const [tagError, setTagError] = useState(false);
  const [photos, setPhotos] = useState<string[]>(
    saved?.photos ?? trip?.photos ?? [],
  );
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Allow destinations west of UTC until their local midnight.
  const [earliest] = useState(() =>
    new Date(Date.now() - 12 * 3600000).toISOString().slice(0, 10),
  );
  const [dates, setDates] = useState({
    from: fields?.startDate ?? trip?.startDate ?? '',
    to: fields?.endDate ?? trip?.endDate ?? '',
  });
  useSavePublication(publication, tags, photos, womenOnly);
  useEffect(() => {
    onBusyChange?.(busy || uploading);
  }, [busy, uploading, onBusyChange]);
  function validateTags(form: HTMLFormElement | null) {
    if (tags.length) return true;
    setTagError(true);
    form
      ?.querySelector<HTMLButtonElement>('.travel-tag-picker button')
      ?.focus();
    return false;
  }
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !validateTags(event.currentTarget) ||
      !validation.validate(event.currentTarget)
    )
      return;
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(form) as Record<string, string>;
    if (values.endDate && values.endDate < values.startDate!) {
      validation.showError(
        event.currentTarget,
        'endDate',
        'End date must be on or after the start date.',
      );
      return;
    }
    if (!user) {
      setError('Log in before publishing a trip.');
      return;
    }
    if (Number(values.initialMembers || 1) >= Number(values.groupSize || 4)) {
      validation.showError(
        event.currentTarget,
        'groupSize',
        'Leave at least one open place for a new traveler.',
      );
      return;
    }
    const input = {
      ...Object.fromEntries(
        Object.entries(values).filter(([, value]) => value.trim() !== ''),
      ),
      organizer: user.name,
      tags,
      womenOnly: preferences?.gender === 'woman' && womenOnly,
      costAccommodation: values.costAccommodation?.trim()
        ? Number(values.costAccommodation)
        : null,
      costTransport: values.costTransport?.trim()
        ? Number(values.costTransport)
        : null,
      costFood: values.costFood?.trim() ? Number(values.costFood) : null,
      photos,
      initialMembers: Number(values.initialMembers || 1),
      budget: budget.trim() === '' ? null : Number(budget),
      currency: values.currency || 'USD',
      groupSize: Number(values.groupSize || 4),
    } as TripInput;
    setBusy(true);
    setError('');
    try {
      const created = await (trip
        ? changeTrip(trip.id, input)
        : createTrip(input, publication.key(input)));
      publication.clear();
      onCreated(created);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      ref={form}
      className="trip-form"
      noValidate
      onInput={validation.onInput}
      onSubmit={submit}
      aria-labelledby="post-trip-heading"
    >
      <div className="trip-form-heading">
        <div>
          {!trip && <p className="eyebrow">MAKE ROOM FOR GOOD COMPANY</p>}
          <h3 id="post-trip-heading">
            {trip ? 'Change plan' : 'Share your next adventure'}
          </h3>
        </div>
        <button
          type="button"
          className="dialog-close"
          aria-label={trip ? 'Close change plan' : 'Close publish trip'}
          onClick={() => {
            publication.clear();
            onCancel();
          }}
          disabled={busy || uploading}
        >
          ×
        </button>
      </div>
      <p>
        Fields are required unless marked optional. Your post is public—use a
        display name and a public meeting point.
      </p>
      <fieldset disabled={busy || uploading}>
        <legend>Tags</legend>
        {tagError && (
          <p id="trip-tags-error" className="trip-error" role="alert">
            Choose at least one travel tag.
          </p>
        )}
        {tags.length === 3 && (
          <p id="trip-tags-hint">Choose up to 3 tags. 3/3 selected.</p>
        )}
        <div
          className="travel-tag-picker selection-tags"
          aria-describedby={
            tagError
              ? 'trip-tags-error'
              : tags.length === 3
                ? 'trip-tags-hint'
                : undefined
          }
        >
          {travelTags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={tags.includes(tag)}
              disabled={!tags.includes(tag) && tags.length >= 3}
              onClick={() => {
                setTagError(false);
                setTags((current) =>
                  current.includes(tag)
                    ? current.filter((value) => value !== tag)
                    : current.length < 3
                      ? [...current, tag]
                      : current,
                );
              }}
            >
              <Icon name={tagIcon[tag]!} />
              {tag}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset disabled={busy || uploading}>
        <legend>Where and when</legend>
        <div className="trip-form-grid">
          {textFields.map((field) => {
            const Input =
              field.name === 'location' || field.name === 'origin'
                ? CityInput
                : 'input';
            return (
              <label key={field.name}>
                {field.label}
                {'optional' in field && field.optional ? ' (optional)' : ''}
                <Input
                  {...(Input === CityInput ? { includeCountry: true } : {})}
                  autoFocus={field.name === 'title'}
                  name={field.name}
                  {...validation.props(field.name)}
                  defaultValue={String(
                    fields?.[field.name] ??
                      trip?.[field.name as keyof Trip] ??
                      '',
                  )}
                  placeholder={field.placeholder}
                  required={!('optional' in field && field.optional)}
                  minLength={field.min}
                  maxLength={field.max}
                />
                {validation.message(field.name)}
              </label>
            );
          })}
          <DateField
            className="trip-wide"
            name="startDate"
            endName="endDate"
            label="Start date"
            required
            min={earliest}
            value={dates}
            validation={validation}
            onChange={setDates}
          />
        </div>
      </fieldset>
      {preferences?.gender === 'woman' && (
        <WomenOnlyChoice
          selected={womenOnly}
          disabled={busy}
          onToggle={() => setWomenOnly((value) => !value)}
        />
      )}
      <OptionalTripSection title="The plan" disabled={busy || uploading}>
        <div className="trip-form-grid">
          {longFields.map((field) => (
            <label className="trip-wide" key={field.name}>
              {field.label}
              <textarea
                rows={3}
                name={field.name}
                {...validation.props(field.name)}
                defaultValue={String(
                  fields?.[field.name] ??
                    trip?.[field.name as keyof Trip] ??
                    '',
                )}
                placeholder={field.placeholder}
                required={field.required}
                minLength={field.min}
                maxLength={field.max}
              />
              {validation.message(field.name)}
            </label>
          ))}
        </div>
      </OptionalTripSection>
      <OptionalTripSection
        title="Budget and group"
        disabled={busy || uploading}
      >
        <p>
          Budget is optional. Add an estimate per person, or leave it blank to
          decide together. Group size includes you.
        </p>
        <div className="trip-form-grid">
          <label>
            Whole-trip budget per person
            <input
              name="budget"
              value={budget}
              onChange={(event) => setBudget(event.target.value)}
              {...validation.props('budget', 'budget-hint')}
              type="number"
              min="0"
              max="10000000"
              step="0.01"
              placeholder="Leave blank for a flexible budget"
            />
            {validation.message('budget')}
            <small id="budget-hint">
              Blank budgets appear as “Flexible budget”.
            </small>
          </label>
          <label>
            Currency (for an estimate)
            <Select
              name="currency"
              defaultValue={fields?.currency ?? trip?.currency}
              disabled={!budget.trim()}
            >
              {currencies.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </Select>
          </label>
          <label>
            Already traveling (you and your friends)
            <input
              name="initialMembers"
              {...validation.props('initialMembers')}
              type="number"
              min="1"
              max="29"
              defaultValue={fields?.initialMembers ?? trip?.participants ?? 1}
            />
            {validation.message('initialMembers')}
          </label>
          <label>
            Total group size
            <input
              name="groupSize"
              {...validation.props('groupSize')}
              type="number"
              min="2"
              max="30"
              defaultValue={fields?.groupSize ?? trip?.groupSize ?? 4}
            />
            {validation.message('groupSize')}
          </label>
          <label>
            Travel style
            <Select
              name="style"
              defaultValue={fields?.style ?? trip?.style ?? ''}
            >
              <option value="">Not specified</option>
              {styles.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </Select>
          </label>
          <label>
            Accommodation
            <Select
              name="accommodation"
              defaultValue={fields?.accommodation ?? trip?.accommodation ?? ''}
            >
              <option value="">Not specified</option>
              {accommodations.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </Select>
          </label>
        </div>
      </OptionalTripSection>
      <OptionalTripSection title="Per head costs" disabled={busy || uploading}>
        <p>Break down your total estimate. Leave unknown amounts blank.</p>
        <div className="trip-form-grid">
          {[
            {
              name: 'costAccommodation',
              label: 'Accommodation',
              icon: 'bed',
            },
            { name: 'costTransport', label: 'Transport', icon: 'road' },
            { name: 'costFood', label: 'Food', icon: 'food' },
          ].map((field) => (
            <label key={field.name}>
              <span className="label-with-icon">
                <Icon name={field.icon as 'bed' | 'road' | 'food'} />
                {field.label}
              </span>
              <input
                name={field.name}
                {...validation.props(field.name)}
                defaultValue={String(
                  fields?.[field.name] ??
                    trip?.[field.name as keyof Trip] ??
                    '',
                )}
                type="number"
                min="0"
                max="10000000"
                step="0.01"
                disabled={!budget.trim()}
                placeholder="Not specified"
              />
              {validation.message(field.name)}
            </label>
          ))}
        </div>
      </OptionalTripSection>
      <PhotoUploader
        id="trip-photos"
        label="Trip photos"
        description="Share the places, route, or experiences you have in mind."
        photos={photos}
        setPhotos={setPhotos}
        busy={busy}
        uploading={uploading}
        setUploading={setUploading}
        setError={setError}
      />
      {error && (
        <p role="alert" className="trip-error">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="trip-primary"
        disabled={busy || uploading}
      >
        {trip
          ? busy
            ? 'Saving…'
            : 'Save changes'
          : busy
            ? 'Publishing…'
            : 'Publish trip →'}
      </button>
    </form>
  );
}

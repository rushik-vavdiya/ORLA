import { useEffect, useMemo, useState } from 'react'
import AreaSuggestField from './AreaSuggestField.jsx'
import SearchableSelect from './SearchableSelect.jsx'
import {
  fetchCities,
  findStateByName,
  getCountries,
  getCountryByName,
  getFlagUrl,
  getStatesOfCountry
} from '../../utils/locationData.js'

const inputStyles = {
  auth: 'box-border h-12 w-full border border-[var(--line)] bg-[var(--ivory)] px-[13px] text-[13px] outline-none transition focus:border-[var(--clay)] focus:ring-1 focus:ring-[var(--clay)]',
  apply:
    'box-border h-12 w-full rounded-lg border border-line bg-ivory px-[13px] text-[13px] outline-none transition focus:border-clay focus:ring-1 focus:ring-clay'
}

const labelClass = 'text-[11px] font-medium uppercase tracking-[0.07em]'

/**
 * Searchable Country → State → City + area + housing society + postal code.
 */
const LocationFields = ({
  country = '',
  state = '',
  city = '',
  area = '',
  society = '',
  postalCode = '',
  onChange,
  required = true,
  variant = 'auth',
  postalRequired = true,
  postalMinLength = 3,
  postalMaxLength = 12,
  idPrefix = 'loc',
  className = '',
  showAreaSuggest = true
}) => {
  const countryMeta = useMemo(() => getCountryByName(country), [country])
  const countryCode = countryMeta?.isoCode || ''

  const states = useMemo(
    () => getStatesOfCountry(countryCode),
    [countryCode]
  )

  const stateMeta = useMemo(
    () => findStateByName(countryCode, state),
    [countryCode, state]
  )

  const [cityNames, setCityNames] = useState([])
  const [citiesLoading, setCitiesLoading] = useState(false)

  useEffect(() => {
    const readyForCities =
      Boolean(country && countryCode) && !(states.length > 0 && !state)

    if (!readyForCities) {
      setCityNames([])
      setCitiesLoading(false)
      return undefined
    }

    const controller = new AbortController()
    let active = true
    setCityNames([])
    setCitiesLoading(true)

    fetchCities(country, state, controller.signal, {
      countryCode,
      stateCode: stateMeta?.isoCode || ''
    })
      .then(list => {
        if (active) setCityNames(list)
      })
      .catch(() => {
        if (active) setCityNames([])
      })
      .finally(() => {
        if (active) setCitiesLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [country, countryCode, state, stateMeta?.isoCode, states.length])

  const citiesForSelect =
    country && countryCode && !(states.length > 0 && !state) ? cityNames : []

  const countryOptions = useMemo(
    () =>
      getCountries().map(item => ({
        value: item.name,
        label: item.name,
        keywords: `${item.name} ${item.isoCode}`,
        leading: item.flag,
        flagSrc: getFlagUrl(item.isoCode),
        isoCode: item.isoCode
      })),
    []
  )

  const stateOptions = useMemo(
    () =>
      states.map(item => ({
        value: item.name,
        label: item.name,
        keywords: `${item.name} ${item.isoCode}`
      })),
    [states]
  )

  const cityOptions = useMemo(
    () =>
      citiesForSelect.map(name => ({
        value: name,
        label: name,
        keywords: name
      })),
    [citiesForSelect]
  )

  const setField = patch => onChange?.(patch)
  const hasStates = states.length > 0
  const cityDisabled = !country || (hasStates && !state)
  const cityPlaceholder = !country
    ? 'Select country first'
    : hasStates && !state
      ? 'Select state first'
      : citiesLoading
        ? 'Type to search cities…'
        : 'Type to search city'

  return (
    <div className={`grid gap-4 ${className}`}>
      <div className='grid gap-4 sm:grid-cols-2'>
        <SearchableSelect
          id={`${idPrefix}-country`}
          label='Country'
          required={required}
          value={country}
          options={countryOptions}
          variant={variant}
          placeholder='Select country'
          onChange={name => {
            setField({
              country: name,
              state: '',
              city: ''
            })
          }}
        />

        {hasStates ? (
          <SearchableSelect
            id={`${idPrefix}-state`}
            label='State / region'
            required={required}
            value={state}
            options={stateOptions}
            variant={variant}
            disabled={!countryCode}
            placeholder={countryCode ? 'Select state' : 'Select country first'}
            emptyMessage='No states found'
            onChange={name => {
              setField({
                state: name,
                city: ''
              })
            }}
          />
        ) : (
          <div className='grid gap-2'>
            <label htmlFor={`${idPrefix}-state`} className={labelClass}>
              State / region
              {required && (
                <span className='text-bad' aria-hidden='true'>
                  {' '}
                  *
                </span>
              )}
            </label>
            <input
              id={`${idPrefix}-state`}
              name='state'
              value={state}
              required={required}
              disabled={!country}
              maxLength={100}
              placeholder={country ? 'State or region' : 'Select country first'}
              onChange={event =>
                setField({ state: event.target.value, city: '' })
              }
              className={inputStyles[variant] || inputStyles.auth}
            />
          </div>
        )}
      </div>

      <div className='grid gap-4 sm:grid-cols-2'>
        <SearchableSelect
          id={`${idPrefix}-city`}
          label='City'
          required={required}
          value={city}
          options={cityOptions}
          variant={variant}
          disabled={cityDisabled}
          loading={citiesLoading}
          allowCustom
          placeholder={cityPlaceholder}
          emptyMessage={
            citiesLoading ? 'Loading cities…' : 'No matches — press Enter to use what you typed'
          }
          onChange={name =>
            setField({
              city: name,
              addressLine1: '',
              addressLine2: '',
              postalCode: ''
            })
          }
        />

        <div className='grid gap-2'>
          <label htmlFor={`${idPrefix}-postal`} className={labelClass}>
            Postal code
            {postalRequired && (
              <span className='text-bad' aria-hidden='true'>
                {' '}
                *
              </span>
            )}
          </label>
          <input
            id={`${idPrefix}-postal`}
            name='postalCode'
            value={postalCode}
            required={postalRequired}
            minLength={postalMinLength}
            maxLength={postalMaxLength}
            autoComplete='postal-code'
            placeholder='Auto-fills from area'
            onChange={event => setField({ postalCode: event.target.value })}
            className={inputStyles[variant] || inputStyles.auth}
          />
        </div>
      </div>

      {showAreaSuggest && (
        <AreaSuggestField
          id={`${idPrefix}-area`}
          label='Area / locality'
          value={area}
          city={city}
          state={state}
          country={country}
          variant={variant}
          disabled={cityDisabled || !city}
          placeholder={
            !city ? 'Select city first' : 'Search or pick area (PIN auto-fills)'
          }
          onChange={name => setField({ addressLine2: name })}
          onSelect={item => {
            const patch = {
              addressLine2: item.name
            }
            if (item.postalCode) patch.postalCode = item.postalCode
            if (item.city) patch.city = item.city
            if (item.state) patch.state = item.state
            setField(patch)
          }}
        />
      )}

      <div className='grid gap-2'>
        <label htmlFor={`${idPrefix}-line1`} className={labelClass}>
          Address line 1
          {required && (
            <span className='text-bad' aria-hidden='true'>
              {' '}
              *
            </span>
          )}
        </label>
        <input
          id={`${idPrefix}-line1`}
          name='addressLine1'
          value={society}
          required={required}
          disabled={cityDisabled || !city}
          maxLength={200}
          autoComplete='address-line1'
          placeholder={
            !city
              ? 'Select city first'
              : 'House / flat no, society, street'
          }
          onChange={event => setField({ addressLine1: event.target.value })}
          className={inputStyles[variant] || inputStyles.auth}
        />
      </div>
    </div>
  )
}

export default LocationFields

{{ config(materialized='view') }}

with source as (
    select *
    from {{ source('visascope_raw', 'raw_visa_requirements_snapshots') }}
    where snapshot_date >= date_sub(current_date(), interval 90 day)
),

cleaned as (
    select
        snapshot_date,
        upper(trim(passport_iso3)) as passport_iso3,
        upper(trim(destination_iso3)) as destination_iso3,
        coalesce(nullif(lower(trim(requirement)), ''), 'visa required') as requirement,
        case
            when upper(trim(passport_iso3)) = upper(trim(destination_iso3)) then 'own_country'
            when lower(trim(category)) in ('visa_free', 'visa_on_arrival', 'e_visa', 'visa_required', 'own_country')
                then lower(trim(category))
            else 'visa_required'
        end as category,
        case
            when days is not null and days > 0 then cast(days as int64)
            else null
        end as days,
        ingested_at
    from source
    where passport_iso3 is not null
      and destination_iso3 is not null
)

select *
from cleaned
qualify row_number() over (
    partition by snapshot_date, passport_iso3, destination_iso3
    order by ingested_at desc
) = 1

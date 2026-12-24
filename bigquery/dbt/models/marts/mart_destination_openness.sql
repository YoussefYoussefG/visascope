{{ config(
    materialized='table',
    cluster_by=['destination_iso3']
) }}

with latest_snapshot as (
    select max(snapshot_date) as max_date
    from {{ ref('stg_visa_requirements') }}
),

latest_rules as (
    select r.*
    from {{ ref('stg_visa_requirements') }} r
    inner join latest_snapshot l
      on r.snapshot_date = l.max_date
    where r.category <> 'own_country'
)

select
    destination_iso3,
    countif(category = 'visa_free') as visa_free_inbound,
    countif(category = 'visa_on_arrival') as visa_on_arrival_inbound,
    countif(category = 'e_visa') as e_visa_inbound,
    countif(category = 'visa_required') as visa_required_inbound,
    countif(category in ('visa_free', 'visa_on_arrival')) as welcoming_score,
    dense_rank() over (
        order by countif(category in ('visa_free', 'visa_on_arrival')) desc,
                 countif(category = 'visa_free') desc
    ) as openness_rank
from latest_rules
group by destination_iso3

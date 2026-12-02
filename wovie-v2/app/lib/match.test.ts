import { describe, expect, it } from 'vitest'
import { rankCandidates, shuffle, tasteProfile, type MatchFilm } from './match'

const DRAMA = 18, CRIME = 80, COMEDY = 35, HORROR = 27, ANIMATION = 16

const film = (id: number, genreIds: number[], year: number | null = 2010, weightedRating = 7): MatchFilm => ({
  id, genreIds, year, weightedRating,
})

describe('tasteProfile', () => {
  it('weighs liked genres up and skipped ones down', () => {
    const profile = tasteProfile([film(1, [DRAMA, CRIME]), film(2, [DRAMA])], [film(3, [COMEDY]), film(4, [CRIME])])
    expect(profile.genres.get(DRAMA)).toBe(1)
    expect(profile.genres.get(CRIME)).toBe(0.25)
    expect(profile.genres.get(COMEDY)).toBe(-0.25)
  })

  it('averages the release years of liked films only', () => {
    expect(tasteProfile([film(1, [], 2000), film(2, [], 2010)], [film(3, [], 1950)]).year).toBe(2005)
    expect(tasteProfile([film(1, [], null)], []).year).toBeNull()
  })
})

describe('rankCandidates', () => {
  const profile = tasteProfile([film(1, [DRAMA, CRIME]), film(2, [DRAMA, CRIME])], [film(3, [HORROR]), film(4, [HORROR])])

  it('puts the film that fits the liked genres first', () => {
    const ranked = rankCandidates(profile, [film(10, [HORROR], 2010, 8), film(11, [DRAMA, CRIME], 2010, 6.5), film(12, [COMEDY])])
    expect(ranked.map(r => r.id)).toEqual([11, 12, 10])
    expect(ranked[0].matchedGenres).toEqual([DRAMA, CRIME])
  })

  it('does not reward a film just for having many genres', () => {
    const ranked = rankCandidates(profile, [film(10, [DRAMA, CRIME, COMEDY, ANIMATION, HORROR]), film(11, [DRAMA, CRIME])])
    expect(ranked[0].id).toBe(11)
  })

  it('breaks a genre tie on rating, then prefers the liked era', () => {
    expect(rankCandidates(profile, [film(10, [DRAMA], 2010, 6), film(11, [DRAMA], 2010, 8)])[0].id).toBe(11)
    expect(rankCandidates(profile, [film(10, [DRAMA], 1960), film(11, [DRAMA], 2012)])[0].id).toBe(11)
  })

  it('nudges films already on the watch later list', () => {
    const ranked = rankCandidates(profile, [film(10, [DRAMA], 2010, 7.2), film(11, [DRAMA], 2010, 7)], new Set([11]))
    expect(ranked[0].id).toBe(11)
  })
})

describe('shuffle', () => {
  it('keeps every item and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5]
    const out = shuffle(input, () => 0.3)
    expect([...out].sort()).toEqual(input)
    expect(input).toEqual([1, 2, 3, 4, 5])
  })
})

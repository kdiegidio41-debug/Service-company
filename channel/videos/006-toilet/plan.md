# The toilet (006), out Tue Dec 29, 2026: how it's built

New script and new scene (Dec 25), 47 seconds: a test whether a shorter home build holds people longer.

**Facts:** a cup does nothing and a fast bucket flushes, because it fills the whole bend; air stops it and makes the gurgle; the tank is there because the supply pipe is too slow
([HowStuffWorks](https://home.howstuffworks.com/toilet2.htm), [Mental Floss](https://mentalfloss.com/article/643935/why-you-can-flush-toilet-pouring-water-right-bowl)). The flapper is the
usual leak, and food coloring in the tank shows it after ten minutes ([EPA](https://www.epa.gov/watersense/fix-leak-week)). Don't say "200 gallons a day": that's an old figure for a constantly running toilet.

**How the scene works.** The toilet is one thick slice with a hollow in it: `lo` is the hollow's lower wall, `hi` its upper one, and a second pair (`lo2`, `hi2`) is the toilet with a straight pipe. Three waters: the bowl
(`Rb`, stops at the level `lvl(t)`), the way up (`Ru`) and the way down (`R2`). **While the siphon runs, the way up stays full even though the bowl is far below it;** that's the whole point of the video. When the bowl is
down to the mouth of the bend, the tail of the water goes up and over (`flushes`: start, full, tail, empty). The duck and the brown one ride along `way`. The house for the last line is set `H`; the roof video opens on the same house.

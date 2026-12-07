import type { $EntityArrayList } from "@package/dev/latvian/mods/kubejs/player";
import type { $Entity } from "@package/net/minecraft/world/entity";
import type { $Level } from "@package/net/minecraft/world/level";
import type { $Vec3, $Vec3_ } from "@package/net/minecraft/world/phys";

/**
 * Shared entity proximity scanner.
 *
 * Repeated calls with the same entity position and radius reuse one
 * `$EntityArrayList` until {@link resetCache} is called.
 *
 * Use {@link scanAroundEntityPosition} when the desired area is anchored to
 * the center of an entity. Use {@link scanAroundEntityBoundingBox} when the
 * area should expand outward from the entity's current bounding box.
 */
export class EntityScanner {
    private static scanCache: Map<string, $EntityArrayList> = new Map();

    /**
     * Resolves an entity scan from the cache or invokes `scanner` once.
     *
     * @param key Stable key describing the entity position or bounding box,
     * plus the requested scan radii.
     * @param scanner Performs the level-wide entity lookup when uncached.
     * @returns The cached or newly generated entity array.
     */
    private static scanForEntities(key: string, scanner: () => $EntityArrayList): $EntityArrayList {
        const cachedEntry = this.scanCache.get(key);

        if (cachedEntry !== undefined) {
            return cachedEntry;
        }

        const scannedEntities = scanner()
        this.scanCache.set(key, scannedEntities);

        return scannedEntities;
    }

    /**
     * Gets entities in an AABB centered on `center`'s bounding-box center.
     *
     * Results are cached for the lifetime of the current server tick.
     *
     * @param center Entity used as the scan origin.
     * @param radius Size used for the horizontal width and depth and for the
     * vertical height of the scan box.
     * @returns Entity array from this tick's cached or uncached scan.
     */
    static scanAroundEntityPosition(center: $Entity, radius: number): $EntityArrayList;

    /**
     * Gets entities in an AABB centered on `center`'s bounding-box center.
     *
     * Results are cached for the lifetime of the current server tick.
     *
     * @param center Entity used as the scan origin.
     * @param xzRadius Size used for the horizontal width and depth of the scan box.
     * @param yRadius Size used for the vertical height of the scan box.
     * @returns Entity array from this tick's cached or uncached scan.
     */
    static scanAroundEntityPosition(center: $Entity, xzRadius: number, yRadius: number): $EntityArrayList;

    static scanAroundEntityPosition(center: $Entity, xzRadius: number, yRadius?: number): $EntityArrayList {
        const actualYRadius = yRadius !== undefined ? yRadius : xzRadius;

        return this.scanAroundPosition(center.getLevel(), center.getBoundingBox().getCenter(), xzRadius, actualYRadius);
    }

    /**
     * Gets entities near `center` by expanding its bounding box uniformly.
     *
     * @param center Entity whose current bounding box is expanded.
     * @param radius Distance added to every side of the bounding box.
     * @returns Entity array from this tick's cached or uncached scan.
     */
    static scanAroundEntityBoundingBox(center: $Entity, radius: number): $EntityArrayList;

    /**
     * Gets entities near `center` by expanding its bounding box with separate
     * horizontal and vertical distances.
     *
     * @param center Entity whose current bounding box is expanded.
     * @param xzRadius Distance added to the width and depth of the bounding box.
     * @param yRadius Distance added to the height of the bounding box.
     * @returns Entity array from this tick's cached or uncached scan.
     */
    static scanAroundEntityBoundingBox(center: $Entity, xzRadius: number, yRadius: number): $EntityArrayList;

    static scanAroundEntityBoundingBox(center: $Entity, xzRadius: number, yRadius?: number): $EntityArrayList {
        const actualYRadius = yRadius !== undefined ? yRadius : xzRadius;
        const centerBoundingBox = center.getBoundingBox();

        const key = `box;${centerBoundingBox.toString()};${xzRadius},${actualYRadius}`;

        return this.scanForEntities(key, () => {
            const level = center.getLevel();
            const scanBox = centerBoundingBox.inflate(xzRadius, actualYRadius, xzRadius);

            // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
            return level.getEntitiesWithin(scanBox);
        })
    }

    private static extractCoordinates(vec3: $Vec3 | $Vec3_): $Vec3_ {
        if (Array.isArray(vec3)) {
            // vec3 is a $Vec3_
            return vec3;
        }

        // vec3 is a $Vec3
        const x = vec3.x();
        const y = vec3.y();
        const z = vec3.z();

        return [x, y, z];
    }

    static scanAroundPosition(level: $Level, center: $Vec3 | $Vec3_, radius: number): $EntityArrayList;

    static scanAroundPosition(level: $Level, center: $Vec3 | $Vec3_, xzRadius: number, yRadius: number): $EntityArrayList;

    static scanAroundPosition(level: $Level, center: $Vec3 | $Vec3_, xzRadius: number, yRadius?: number): $EntityArrayList {
        const actualYRadius = yRadius !== undefined ? yRadius : xzRadius;
        const centerCoords = this.extractCoordinates(center);

        const dim = level.getDimensionKey().toString();
        const key = `pos;${dim},${centerCoords[0]},${centerCoords[1]},${centerCoords[2]};${xzRadius},${actualYRadius}`;

        return this.scanForEntities(key, () => {
            const scanBox = AABB.ofSize(centerCoords, xzRadius * 2, actualYRadius * 2, xzRadius * 2);

            // @ts-expect-error ProbeJS does not mark $AABB as assignable to $AABB_
            return level.getEntitiesWithin(scanBox);
        });
    }

    /** Clears the proximity cache, invalidating entity lists from earlier ticks. */
    static resetCache() {
        this.scanCache.clear();
    }
}

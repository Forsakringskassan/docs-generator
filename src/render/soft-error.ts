/**
 * @public
 */
export interface SoftErrorDetails {
    ELINKTARGET: {
        key: string;
        hash: string | undefined;
        title: string | undefined;
    };
    /** thrown when a document links to a heading/anchor which was not found in the target document */
    ELINKANCHOR: {
        /** link source (source filename) */
        from: string;
        /** link target (source filename) */
        to: string;
        /** link anchor (excludes leading `#`) */
        anchor: string;
        /** available headings */
        available: Set<string>;
    };
    ELINKFORMAT: undefined;
    ELINKPARTIAL: {
        key: string;
        hash: string | undefined;
        title: string | undefined;
    };
    EINCLUDETARGET: { id: string };
    EINCLUDERECURSION: undefined;
    ETAGMISSING: undefined;
    EVARIABLEFORMAT: undefined;
    EVARIABLETARGET: {
        key: string;
    };
}

/**
 * @public
 */
export type SoftErrorCode = keyof SoftErrorDetails;

/**
 * A soft error than can be recovered from.
 *
 * @public
 */
export class SoftError<T extends SoftErrorCode> extends Error {
    public readonly code: T;
    public readonly details: SoftErrorDetails[T];

    /**
     * @internal
     */
    public constructor(
        code: T,
        message: string,
        ...args: SoftErrorDetails[T] extends undefined
            ? []
            : [SoftErrorDetails[T]]
    ) {
        super(message);
        this.name = "SoftError";
        this.code = code;
        const [details] = args;

        /* eslint-disable-next-line @typescript-eslint/non-nullable-type-assertion-style -- works as intended */
        this.details = details as typeof this.details;
    }
}

/**
 * @public
 */
export type SoftErrorType = {
    [T in SoftErrorCode]: SoftError<T>;
}[SoftErrorCode];

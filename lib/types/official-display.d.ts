/** Official-style display names and badge for OpenCode Go DeepSeek models in pickers. */
export type OfficialDisplayTone = 'neutral' | 'info' | 'success' | 'warning';
export interface OfficialModelDisplay {
    readonly name: string;
    readonly badge?: {
        readonly text: string;
        readonly tone: OfficialDisplayTone;
    };
}
export declare function officialDisplayOf(id: string): OfficialModelDisplay | undefined;

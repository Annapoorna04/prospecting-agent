import { BaseComponent } from '../../base';
import { MbscSegmentedGroupOptions } from './segmented.types.public';
import * as i0 from "@angular/core";
/** @hidden */
export declare class SegmentedGroupBase extends BaseComponent<MbscSegmentedGroupOptions, any> {
    static defaults: MbscSegmentedGroupOptions;
    protected static _name: string;
    _groupClass?: string;
    _groupOpt: any;
    _name: string;
    private _unlisten?;
    private _id;
    _onChange: (ev: any, val: any) => void;
    _change(value: any): void;
    protected _render(s: MbscSegmentedGroupOptions): void;
    protected _updated(): void;
    protected _destroy(): void;
    private _setupDrag;
    private _cleanupDrag;
    static ɵfac: i0.ɵɵFactoryDeclaration<SegmentedGroupBase, never>;
    static ɵdir: i0.ɵɵDirectiveDeclaration<SegmentedGroupBase, "[mbsc-sgr-b]", never, {}, {}, never>;
}

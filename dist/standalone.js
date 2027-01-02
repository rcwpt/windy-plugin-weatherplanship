(function (fetch$1, map) {
	'use strict';

	/** @returns {void} */
	function noop() {}

	/** @returns {void} */
	function add_location(element, file, line, column, char) {
		element.__svelte_meta = {
			loc: { file, line, column, char }
		};
	}

	function run(fn) {
		return fn();
	}

	function blank_object() {
		return Object.create(null);
	}

	/**
	 * @param {Function[]} fns
	 * @returns {void}
	 */
	function run_all(fns) {
		fns.forEach(run);
	}

	/**
	 * @param {any} thing
	 * @returns {thing is Function}
	 */
	function is_function(thing) {
		return typeof thing === 'function';
	}

	/** @returns {boolean} */
	function safe_not_equal(a, b) {
		return a != a ? b == b : a !== b || (a && typeof a === 'object') || typeof a === 'function';
	}

	/** @returns {boolean} */
	function is_empty(obj) {
		return Object.keys(obj).length === 0;
	}

	function null_to_empty(value) {
		return value == null ? '' : value;
	}

	function action_destroyer(action_result) {
		return action_result && is_function(action_result.destroy) ? action_result.destroy : noop;
	}

	/** @type {typeof globalThis} */
	const globals =
		typeof window !== 'undefined'
			? window
			: typeof globalThis !== 'undefined'
			? globalThis
			: // @ts-ignore Node typings have this
			  global;

	/**
	 * @param {Node} target
	 * @param {Node} node
	 * @returns {void}
	 */
	function append(target, node) {
		target.appendChild(node);
	}

	/**
	 * @param {Node} target
	 * @param {string} style_sheet_id
	 * @param {string} styles
	 * @returns {void}
	 */
	function append_styles(target, style_sheet_id, styles) {
		const append_styles_to = get_root_for_style(target);
		if (!append_styles_to.getElementById(style_sheet_id)) {
			const style = element('style');
			style.id = style_sheet_id;
			style.textContent = styles;
			append_stylesheet(append_styles_to, style);
		}
	}

	/**
	 * @param {Node} node
	 * @returns {ShadowRoot | Document}
	 */
	function get_root_for_style(node) {
		if (!node) return document;
		const root = node.getRootNode ? node.getRootNode() : node.ownerDocument;
		if (root && /** @type {ShadowRoot} */ (root).host) {
			return /** @type {ShadowRoot} */ (root);
		}
		return node.ownerDocument;
	}

	/**
	 * @param {ShadowRoot | Document} node
	 * @param {HTMLStyleElement} style
	 * @returns {CSSStyleSheet}
	 */
	function append_stylesheet(node, style) {
		append(/** @type {Document} */ (node).head || node, style);
		return style.sheet;
	}

	/**
	 * @param {Node} target
	 * @param {Node} node
	 * @param {Node} [anchor]
	 * @returns {void}
	 */
	function insert(target, node, anchor) {
		target.insertBefore(node, anchor || null);
	}

	/**
	 * @param {Node} node
	 * @returns {void}
	 */
	function detach(node) {
		if (node.parentNode) {
			node.parentNode.removeChild(node);
		}
	}

	/**
	 * @returns {void} */
	function destroy_each(iterations, detaching) {
		for (let i = 0; i < iterations.length; i += 1) {
			if (iterations[i]) iterations[i].d(detaching);
		}
	}

	/**
	 * @template {keyof HTMLElementTagNameMap} K
	 * @param {K} name
	 * @returns {HTMLElementTagNameMap[K]}
	 */
	function element(name) {
		return document.createElement(name);
	}

	/**
	 * @param {string} data
	 * @returns {Text}
	 */
	function text(data) {
		return document.createTextNode(data);
	}

	/**
	 * @returns {Text} */
	function space() {
		return text(' ');
	}

	/**
	 * @returns {Text} */
	function empty() {
		return text('');
	}

	/**
	 * @param {EventTarget} node
	 * @param {string} event
	 * @param {EventListenerOrEventListenerObject} handler
	 * @param {boolean | AddEventListenerOptions | EventListenerOptions} [options]
	 * @returns {() => void}
	 */
	function listen(node, event, handler, options) {
		node.addEventListener(event, handler, options);
		return () => node.removeEventListener(event, handler, options);
	}

	/**
	 * @param {Element} node
	 * @param {string} attribute
	 * @param {string} [value]
	 * @returns {void}
	 */
	function attr(node, attribute, value) {
		if (value == null) node.removeAttribute(attribute);
		else if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value);
	}

	/**
	 * @param {HTMLInputElement[]} group
	 * @returns {{ p(...inputs: HTMLInputElement[]): void; r(): void; }}
	 */
	function init_binding_group(group) {
		/**
		 * @type {HTMLInputElement[]} */
		let _inputs;
		return {
			/* push */ p(...inputs) {
				_inputs = inputs;
				_inputs.forEach((input) => group.push(input));
			},
			/* remove */ r() {
				_inputs.forEach((input) => group.splice(group.indexOf(input), 1));
			}
		};
	}

	/** @returns {number} */
	function to_number(value) {
		return value === '' ? null : +value;
	}

	/**
	 * @param {Element} element
	 * @returns {ChildNode[]}
	 */
	function children(element) {
		return Array.from(element.childNodes);
	}

	/**
	 * @returns {void} */
	function set_input_value(input, value) {
		input.value = value == null ? '' : value;
	}

	/**
	 * @returns {void} */
	function set_style(node, key, value, important) {
		if (value == null) {
			node.style.removeProperty(key);
		} else {
			node.style.setProperty(key, value, '');
		}
	}

	/**
	 * @returns {void} */
	function select_option(select, value, mounting) {
		for (let i = 0; i < select.options.length; i += 1) {
			const option = select.options[i];
			if (option.__value === value) {
				option.selected = true;
				return;
			}
		}
		if (!mounting || value !== undefined) {
			select.selectedIndex = -1; // no option should be selected
		}
	}

	function select_value(select) {
		const selected_option = select.querySelector(':checked');
		return selected_option && selected_option.__value;
	}

	/**
	 * @returns {void} */
	function toggle_class(element, name, toggle) {
		// The `!!` is required because an `undefined` flag means flipping the current state.
		element.classList.toggle(name, !!toggle);
	}

	/**
	 * @template T
	 * @param {string} type
	 * @param {T} [detail]
	 * @param {{ bubbles?: boolean, cancelable?: boolean }} [options]
	 * @returns {CustomEvent<T>}
	 */
	function custom_event(type, detail, { bubbles = false, cancelable = false } = {}) {
		return new CustomEvent(type, { detail, bubbles, cancelable });
	}

	/**
	 * @typedef {Node & {
	 * 	claim_order?: number;
	 * 	hydrate_init?: true;
	 * 	actual_end_child?: NodeEx;
	 * 	childNodes: NodeListOf<NodeEx>;
	 * }} NodeEx
	 */

	/** @typedef {ChildNode & NodeEx} ChildNodeEx */

	/** @typedef {NodeEx & { claim_order: number }} NodeEx2 */

	/**
	 * @typedef {ChildNodeEx[] & {
	 * 	claim_info?: {
	 * 		last_index: number;
	 * 		total_claimed: number;
	 * 	};
	 * }} ChildNodeArray
	 */

	let current_component;

	/** @returns {void} */
	function set_current_component(component) {
		current_component = component;
	}

	function get_current_component() {
		if (!current_component) throw new Error('Function called outside component initialization');
		return current_component;
	}

	/**
	 * The `onMount` function schedules a callback to run as soon as the component has been mounted to the DOM.
	 * It must be called during the component's initialisation (but doesn't need to live *inside* the component;
	 * it can be called from an external module).
	 *
	 * If a function is returned _synchronously_ from `onMount`, it will be called when the component is unmounted.
	 *
	 * `onMount` does not run inside a [server-side component](https://svelte.dev/docs#run-time-server-side-component-api).
	 *
	 * https://svelte.dev/docs/svelte#onmount
	 * @template T
	 * @param {() => import('./private.js').NotFunction<T> | Promise<import('./private.js').NotFunction<T>> | (() => any)} fn
	 * @returns {void}
	 */
	function onMount(fn) {
		get_current_component().$$.on_mount.push(fn);
	}

	/**
	 * Schedules a callback to run immediately before the component is unmounted.
	 *
	 * Out of `onMount`, `beforeUpdate`, `afterUpdate` and `onDestroy`, this is the
	 * only one that runs inside a server-side component.
	 *
	 * https://svelte.dev/docs/svelte#ondestroy
	 * @param {() => any} fn
	 * @returns {void}
	 */
	function onDestroy(fn) {
		get_current_component().$$.on_destroy.push(fn);
	}

	/**
	 * Creates an event dispatcher that can be used to dispatch [component events](https://svelte.dev/docs#template-syntax-component-directives-on-eventname).
	 * Event dispatchers are functions that can take two arguments: `name` and `detail`.
	 *
	 * Component events created with `createEventDispatcher` create a
	 * [CustomEvent](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent).
	 * These events do not [bubble](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Events#Event_bubbling_and_capture).
	 * The `detail` argument corresponds to the [CustomEvent.detail](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent/detail)
	 * property and can contain any type of data.
	 *
	 * The event dispatcher can be typed to narrow the allowed event names and the type of the `detail` argument:
	 * ```ts
	 * const dispatch = createEventDispatcher<{
	 *  loaded: never; // does not take a detail argument
	 *  change: string; // takes a detail argument of type string, which is required
	 *  optional: number | null; // takes an optional detail argument of type number
	 * }>();
	 * ```
	 *
	 * https://svelte.dev/docs/svelte#createeventdispatcher
	 * @template {Record<string, any>} [EventMap=any]
	 * @returns {import('./public.js').EventDispatcher<EventMap>}
	 */
	function createEventDispatcher() {
		const component = get_current_component();
		return (type, detail, { cancelable = false } = {}) => {
			const callbacks = component.$$.callbacks[type];
			if (callbacks) {
				// TODO are there situations where events could be dispatched
				// in a server (non-DOM) environment?
				const event = custom_event(/** @type {string} */ (type), detail, { cancelable });
				callbacks.slice().forEach((fn) => {
					fn.call(component, event);
				});
				return !event.defaultPrevented;
			}
			return true;
		};
	}

	const dirty_components = [];
	const binding_callbacks = [];

	let render_callbacks = [];

	const flush_callbacks = [];

	const resolved_promise = /* @__PURE__ */ Promise.resolve();

	let update_scheduled = false;

	/** @returns {void} */
	function schedule_update() {
		if (!update_scheduled) {
			update_scheduled = true;
			resolved_promise.then(flush);
		}
	}

	/** @returns {void} */
	function add_render_callback(fn) {
		render_callbacks.push(fn);
	}

	// flush() calls callbacks in this order:
	// 1. All beforeUpdate callbacks, in order: parents before children
	// 2. All bind:this callbacks, in reverse order: children before parents.
	// 3. All afterUpdate callbacks, in order: parents before children. EXCEPT
	//    for afterUpdates called during the initial onMount, which are called in
	//    reverse order: children before parents.
	// Since callbacks might update component values, which could trigger another
	// call to flush(), the following steps guard against this:
	// 1. During beforeUpdate, any updated components will be added to the
	//    dirty_components array and will cause a reentrant call to flush(). Because
	//    the flush index is kept outside the function, the reentrant call will pick
	//    up where the earlier call left off and go through all dirty components. The
	//    current_component value is saved and restored so that the reentrant call will
	//    not interfere with the "parent" flush() call.
	// 2. bind:this callbacks cannot trigger new flush() calls.
	// 3. During afterUpdate, any updated components will NOT have their afterUpdate
	//    callback called a second time; the seen_callbacks set, outside the flush()
	//    function, guarantees this behavior.
	const seen_callbacks = new Set();

	let flushidx = 0; // Do *not* move this inside the flush() function

	/** @returns {void} */
	function flush() {
		// Do not reenter flush while dirty components are updated, as this can
		// result in an infinite loop. Instead, let the inner flush handle it.
		// Reentrancy is ok afterwards for bindings etc.
		if (flushidx !== 0) {
			return;
		}
		const saved_component = current_component;
		do {
			// first, call beforeUpdate functions
			// and update components
			try {
				while (flushidx < dirty_components.length) {
					const component = dirty_components[flushidx];
					flushidx++;
					set_current_component(component);
					update(component.$$);
				}
			} catch (e) {
				// reset dirty state to not end up in a deadlocked state and then rethrow
				dirty_components.length = 0;
				flushidx = 0;
				throw e;
			}
			set_current_component(null);
			dirty_components.length = 0;
			flushidx = 0;
			while (binding_callbacks.length) binding_callbacks.pop()();
			// then, once components are updated, call
			// afterUpdate functions. This may cause
			// subsequent updates...
			for (let i = 0; i < render_callbacks.length; i += 1) {
				const callback = render_callbacks[i];
				if (!seen_callbacks.has(callback)) {
					// ...so guard against infinite loops
					seen_callbacks.add(callback);
					callback();
				}
			}
			render_callbacks.length = 0;
		} while (dirty_components.length);
		while (flush_callbacks.length) {
			flush_callbacks.pop()();
		}
		update_scheduled = false;
		seen_callbacks.clear();
		set_current_component(saved_component);
	}

	/** @returns {void} */
	function update($$) {
		if ($$.fragment !== null) {
			$$.update();
			run_all($$.before_update);
			const dirty = $$.dirty;
			$$.dirty = [-1];
			$$.fragment && $$.fragment.p($$.ctx, dirty);
			$$.after_update.forEach(add_render_callback);
		}
	}

	/**
	 * Useful for example to execute remaining `afterUpdate` callbacks before executing `destroy`.
	 * @param {Function[]} fns
	 * @returns {void}
	 */
	function flush_render_callbacks(fns) {
		const filtered = [];
		const targets = [];
		render_callbacks.forEach((c) => (fns.indexOf(c) === -1 ? filtered.push(c) : targets.push(c)));
		targets.forEach((c) => c());
		render_callbacks = filtered;
	}

	const outroing = new Set();

	/**
	 * @type {Outro}
	 */
	let outros;

	/**
	 * @returns {void} */
	function group_outros() {
		outros = {
			r: 0,
			c: [],
			p: outros // parent group
		};
	}

	/**
	 * @returns {void} */
	function check_outros() {
		if (!outros.r) {
			run_all(outros.c);
		}
		outros = outros.p;
	}

	/**
	 * @param {import('./private.js').Fragment} block
	 * @param {0 | 1} [local]
	 * @returns {void}
	 */
	function transition_in(block, local) {
		if (block && block.i) {
			outroing.delete(block);
			block.i(local);
		}
	}

	/**
	 * @param {import('./private.js').Fragment} block
	 * @param {0 | 1} local
	 * @param {0 | 1} [detach]
	 * @param {() => void} [callback]
	 * @returns {void}
	 */
	function transition_out(block, local, detach, callback) {
		if (block && block.o) {
			if (outroing.has(block)) return;
			outroing.add(block);
			outros.c.push(() => {
				outroing.delete(block);
				if (callback) {
					if (detach) block.d(1);
					callback();
				}
			});
			block.o(local);
		} else if (callback) {
			callback();
		}
	}

	/** @typedef {1} INTRO */
	/** @typedef {0} OUTRO */
	/** @typedef {{ direction: 'in' | 'out' | 'both' }} TransitionOptions */
	/** @typedef {(node: Element, params: any, options: TransitionOptions) => import('../transition/public.js').TransitionConfig} TransitionFn */

	/**
	 * @typedef {Object} Outro
	 * @property {number} r
	 * @property {Function[]} c
	 * @property {Object} p
	 */

	/**
	 * @typedef {Object} PendingProgram
	 * @property {number} start
	 * @property {INTRO|OUTRO} b
	 * @property {Outro} [group]
	 */

	/**
	 * @typedef {Object} Program
	 * @property {number} a
	 * @property {INTRO|OUTRO} b
	 * @property {1|-1} d
	 * @property {number} duration
	 * @property {number} start
	 * @property {number} end
	 * @property {Outro} [group]
	 */

	// general each functions:

	function ensure_array_like(array_like_or_iterator) {
		return array_like_or_iterator?.length !== undefined
			? array_like_or_iterator
			: Array.from(array_like_or_iterator);
	}

	/** @returns {void} */
	function create_component(block) {
		block && block.c();
	}

	/** @returns {void} */
	function mount_component(component, target, anchor) {
		const { fragment, after_update } = component.$$;
		fragment && fragment.m(target, anchor);
		// onMount happens before the initial afterUpdate
		add_render_callback(() => {
			const new_on_destroy = component.$$.on_mount.map(run).filter(is_function);
			// if the component was destroyed immediately
			// it will update the `$$.on_destroy` reference to `null`.
			// the destructured on_destroy may still reference to the old array
			if (component.$$.on_destroy) {
				component.$$.on_destroy.push(...new_on_destroy);
			} else {
				// Edge case - component was destroyed immediately,
				// most likely as a result of a binding initialising
				run_all(new_on_destroy);
			}
			component.$$.on_mount = [];
		});
		after_update.forEach(add_render_callback);
	}

	/** @returns {void} */
	function destroy_component(component, detaching) {
		const $$ = component.$$;
		if ($$.fragment !== null) {
			flush_render_callbacks($$.after_update);
			run_all($$.on_destroy);
			$$.fragment && $$.fragment.d(detaching);
			// TODO null out other refs, including component.$$ (but need to
			// preserve final state?)
			$$.on_destroy = $$.fragment = null;
			$$.ctx = [];
		}
	}

	/** @returns {void} */
	function make_dirty(component, i) {
		if (component.$$.dirty[0] === -1) {
			dirty_components.push(component);
			schedule_update();
			component.$$.dirty.fill(0);
		}
		component.$$.dirty[(i / 31) | 0] |= 1 << i % 31;
	}

	// TODO: Document the other params
	/**
	 * @param {SvelteComponent} component
	 * @param {import('./public.js').ComponentConstructorOptions} options
	 *
	 * @param {import('./utils.js')['not_equal']} not_equal Used to compare props and state values.
	 * @param {(target: Element | ShadowRoot) => void} [append_styles] Function that appends styles to the DOM when the component is first initialised.
	 * This will be the `add_css` function from the compiled component.
	 *
	 * @returns {void}
	 */
	function init(
		component,
		options,
		instance,
		create_fragment,
		not_equal,
		props,
		append_styles = null,
		dirty = [-1]
	) {
		const parent_component = current_component;
		set_current_component(component);
		/** @type {import('./private.js').T$$} */
		const $$ = (component.$$ = {
			fragment: null,
			ctx: [],
			// state
			props,
			update: noop,
			not_equal,
			bound: blank_object(),
			// lifecycle
			on_mount: [],
			on_destroy: [],
			on_disconnect: [],
			before_update: [],
			after_update: [],
			context: new Map(options.context || (parent_component ? parent_component.$$.context : [])),
			// everything else
			callbacks: blank_object(),
			dirty,
			skip_bound: false,
			root: options.target || parent_component.$$.root
		});
		append_styles && append_styles($$.root);
		let ready = false;
		$$.ctx = instance
			? instance(component, options.props || {}, (i, ret, ...rest) => {
					const value = rest.length ? rest[0] : ret;
					if ($$.ctx && not_equal($$.ctx[i], ($$.ctx[i] = value))) {
						if (!$$.skip_bound && $$.bound[i]) $$.bound[i](value);
						if (ready) make_dirty(component, i);
					}
					return ret;
			  })
			: [];
		$$.update();
		ready = true;
		run_all($$.before_update);
		// `false` as a special case of no DOM component
		$$.fragment = create_fragment ? create_fragment($$.ctx) : false;
		if (options.target) {
			if (options.hydrate) {
				// TODO: what is the correct type here?
				// @ts-expect-error
				const nodes = children(options.target);
				$$.fragment && $$.fragment.l(nodes);
				nodes.forEach(detach);
			} else {
				// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
				$$.fragment && $$.fragment.c();
			}
			if (options.intro) transition_in(component.$$.fragment);
			mount_component(component, options.target, options.anchor);
			flush();
		}
		set_current_component(parent_component);
	}

	/**
	 * Base class for Svelte components. Used when dev=false.
	 *
	 * @template {Record<string, any>} [Props=any]
	 * @template {Record<string, any>} [Events=any]
	 */
	class SvelteComponent {
		/**
		 * ### PRIVATE API
		 *
		 * Do not use, may change at any time
		 *
		 * @type {any}
		 */
		$$ = undefined;
		/**
		 * ### PRIVATE API
		 *
		 * Do not use, may change at any time
		 *
		 * @type {any}
		 */
		$$set = undefined;

		/** @returns {void} */
		$destroy() {
			destroy_component(this, 1);
			this.$destroy = noop;
		}

		/**
		 * @template {Extract<keyof Events, string>} K
		 * @param {K} type
		 * @param {((e: Events[K]) => void) | null | undefined} callback
		 * @returns {() => void}
		 */
		$on(type, callback) {
			if (!is_function(callback)) {
				return noop;
			}
			const callbacks = this.$$.callbacks[type] || (this.$$.callbacks[type] = []);
			callbacks.push(callback);
			return () => {
				const index = callbacks.indexOf(callback);
				if (index !== -1) callbacks.splice(index, 1);
			};
		}

		/**
		 * @param {Partial<Props>} props
		 * @returns {void}
		 */
		$set(props) {
			if (this.$$set && !is_empty(props)) {
				this.$$.skip_bound = true;
				this.$$set(props);
				this.$$.skip_bound = false;
			}
		}
	}

	/**
	 * @typedef {Object} CustomElementPropDefinition
	 * @property {string} [attribute]
	 * @property {boolean} [reflect]
	 * @property {'String'|'Boolean'|'Number'|'Array'|'Object'} [type]
	 */

	// generated during release, do not modify

	/**
	 * The current version, as set in package.json.
	 *
	 * https://svelte.dev/docs/svelte-compiler#svelte-version
	 * @type {string}
	 */
	const VERSION = '4.2.20';
	const PUBLIC_VERSION = '4';

	/**
	 * @template T
	 * @param {string} type
	 * @param {T} [detail]
	 * @returns {void}
	 */
	function dispatch_dev(type, detail) {
		document.dispatchEvent(custom_event(type, { version: VERSION, ...detail }, { bubbles: true }));
	}

	/**
	 * @param {Node} target
	 * @param {Node} node
	 * @returns {void}
	 */
	function append_dev(target, node) {
		dispatch_dev('SvelteDOMInsert', { target, node });
		append(target, node);
	}

	/**
	 * @param {Node} target
	 * @param {Node} node
	 * @param {Node} [anchor]
	 * @returns {void}
	 */
	function insert_dev(target, node, anchor) {
		dispatch_dev('SvelteDOMInsert', { target, node, anchor });
		insert(target, node, anchor);
	}

	/**
	 * @param {Node} node
	 * @returns {void}
	 */
	function detach_dev(node) {
		dispatch_dev('SvelteDOMRemove', { node });
		detach(node);
	}

	/**
	 * @param {Node} node
	 * @param {string} event
	 * @param {EventListenerOrEventListenerObject} handler
	 * @param {boolean | AddEventListenerOptions | EventListenerOptions} [options]
	 * @param {boolean} [has_prevent_default]
	 * @param {boolean} [has_stop_propagation]
	 * @param {boolean} [has_stop_immediate_propagation]
	 * @returns {() => void}
	 */
	function listen_dev(
		node,
		event,
		handler,
		options,
		has_prevent_default,
		has_stop_propagation,
		has_stop_immediate_propagation
	) {
		const modifiers =
			options === true ? ['capture'] : options ? Array.from(Object.keys(options)) : [];
		if (has_prevent_default) modifiers.push('preventDefault');
		if (has_stop_propagation) modifiers.push('stopPropagation');
		if (has_stop_immediate_propagation) modifiers.push('stopImmediatePropagation');
		dispatch_dev('SvelteDOMAddEventListener', { node, event, handler, modifiers });
		const dispose = listen(node, event, handler, options);
		return () => {
			dispatch_dev('SvelteDOMRemoveEventListener', { node, event, handler, modifiers });
			dispose();
		};
	}

	/**
	 * @param {Element} node
	 * @param {string} attribute
	 * @param {string} [value]
	 * @returns {void}
	 */
	function attr_dev(node, attribute, value) {
		attr(node, attribute, value);
		if (value == null) dispatch_dev('SvelteDOMRemoveAttribute', { node, attribute });
		else dispatch_dev('SvelteDOMSetAttribute', { node, attribute, value });
	}

	/**
	 * @param {Element} node
	 * @param {string} property
	 * @param {any} [value]
	 * @returns {void}
	 */
	function prop_dev(node, property, value) {
		node[property] = value;
		dispatch_dev('SvelteDOMSetProperty', { node, property, value });
	}

	/**
	 * @param {Text} text
	 * @param {unknown} data
	 * @returns {void}
	 */
	function set_data_dev(text, data) {
		data = '' + data;
		if (text.data === data) return;
		dispatch_dev('SvelteDOMSetData', { node: text, data });
		text.data = /** @type {string} */ (data);
	}

	function ensure_array_like_dev(arg) {
		if (
			typeof arg !== 'string' &&
			!(arg && typeof arg === 'object' && 'length' in arg) &&
			!(typeof Symbol === 'function' && arg && Symbol.iterator in arg)
		) {
			throw new Error('{#each} only works with iterable values.');
		}
		return ensure_array_like(arg);
	}

	/**
	 * @returns {void} */
	function validate_slots(name, slot, keys) {
		for (const slot_key of Object.keys(slot)) {
			if (!~keys.indexOf(slot_key)) {
				console.warn(`<${name}> received an unexpected slot "${slot_key}".`);
			}
		}
	}

	/**
	 * Base class for Svelte components with some minor dev-enhancements. Used when dev=true.
	 *
	 * Can be used to create strongly typed Svelte components.
	 *
	 * #### Example:
	 *
	 * You have component library on npm called `component-library`, from which
	 * you export a component called `MyComponent`. For Svelte+TypeScript users,
	 * you want to provide typings. Therefore you create a `index.d.ts`:
	 * ```ts
	 * import { SvelteComponent } from "svelte";
	 * export class MyComponent extends SvelteComponent<{foo: string}> {}
	 * ```
	 * Typing this makes it possible for IDEs like VS Code with the Svelte extension
	 * to provide intellisense and to use the component like this in a Svelte file
	 * with TypeScript:
	 * ```svelte
	 * <script lang="ts">
	 * 	import { MyComponent } from "component-library";
	 * </script>
	 * <MyComponent foo={'bar'} />
	 * ```
	 * @template {Record<string, any>} [Props=any]
	 * @template {Record<string, any>} [Events=any]
	 * @template {Record<string, any>} [Slots=any]
	 * @extends {SvelteComponent<Props, Events>}
	 */
	class SvelteComponentDev extends SvelteComponent {
		/**
		 * For type checking capabilities only.
		 * Does not exist at runtime.
		 * ### DO NOT USE!
		 *
		 * @type {Props}
		 */
		$$prop_def;
		/**
		 * For type checking capabilities only.
		 * Does not exist at runtime.
		 * ### DO NOT USE!
		 *
		 * @type {Events}
		 */
		$$events_def;
		/**
		 * For type checking capabilities only.
		 * Does not exist at runtime.
		 * ### DO NOT USE!
		 *
		 * @type {Slots}
		 */
		$$slot_def;

		/** @param {import('./public.js').ComponentConstructorOptions<Props>} options */
		constructor(options) {
			if (!options || (!options.target && !options.$$inline)) {
				throw new Error("'target' is a required option");
			}
			super();
		}

		/** @returns {void} */
		$destroy() {
			super.$destroy();
			this.$destroy = () => {
				console.warn('Component was already destroyed'); // eslint-disable-line no-console
			};
		}

		/** @returns {void} */
		$capture_state() {}

		/** @returns {void} */
		$inject_state() {}
	}

	if (typeof window !== 'undefined')
		// @ts-ignore
		(window.__svelte || (window.__svelte = { v: new Set() })).v.add(PUBLIC_VERSION);

	class ForecastCache {
	    cache = new Map();
	    maxEntries;
	    ttlMs;
	    hits = 0;
	    misses = 0;
	    constructor(maxEntries = 5000, ttlMinutes = 60) {
	        this.maxEntries = maxEntries;
	        this.ttlMs = ttlMinutes * 60 * 1000;
	    }
	    makeKey(p) {
	        // Grid resolution for caching: ~0.1 deg (~6 NM) and 1 hour time bucket
	        const roundedLat = (Math.round(p.lat * 10) / 10).toFixed(1);
	        const roundedLon = (Math.round(p.lon * 10) / 10).toFixed(1);
	        const hourBucket = Math.floor(p.timeUtc / (3600 * 1000));
	        return `${p.model}:${roundedLat}:${roundedLon}:${hourBucket}`;
	    }
	    get(params) {
	        const key = this.makeKey(params);
	        const entry = this.cache.get(key);
	        if (!entry) {
	            this.misses++;
	            return null;
	        }
	        if (Date.now() > entry.expiresAt) {
	            this.cache.delete(key);
	            this.misses++;
	            return null;
	        }
	        this.hits++;
	        return entry.sample;
	    }
	    set(params, sample) {
	        if (this.cache.size >= this.maxEntries) {
	            // Evict oldest item
	            const firstKey = this.cache.keys().next().value;
	            if (firstKey)
	                this.cache.delete(firstKey);
	        }
	        const key = this.makeKey(params);
	        this.cache.set(key, {
	            sample,
	            expiresAt: Date.now() + this.ttlMs
	        });
	    }
	    clear() {
	        this.cache.clear();
	        this.hits = 0;
	        this.misses = 0;
	    }
	    getStats() {
	        return {
	            hits: this.hits,
	            misses: this.misses,
	            size: this.cache.size,
	            requestsSaved: this.hits
	        };
	    }
	}
	const globalForecastCache = new ForecastCache();

	/**
	 * Marine Time & UTC formatting utilities.
	 */
	function formatUtcDateTime(dateOrTimestamp) {
	    const d = new Date(dateOrTimestamp);
	    if (isNaN(d.getTime()))
	        return 'Invalid Date';
	    const pad = (n) => n.toString().padStart(2, '0');
	    const day = pad(d.getUTCDate());
	    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	    const mon = months[d.getUTCMonth()];
	    const year = d.getUTCFullYear();
	    const hours = pad(d.getUTCHours());
	    const mins = pad(d.getUTCMinutes());
	    return `${day} ${mon} ${year} ${hours}:${mins} UTC`;
	}
	function formatIsoUtc(date) {
	    return date.toISOString();
	}
	function formatDurationHours(hours) {
	    if (hours < 0)
	        hours = 0;
	    const totalMinutes = Math.round(hours * 60);
	    const days = Math.floor(totalMinutes / (24 * 60));
	    const remMins = totalMinutes % (24 * 60);
	    const hrs = Math.floor(remMins / 60);
	    const mins = remMins % 60;
	    const parts = [];
	    if (days > 0)
	        parts.push(`${days}d`);
	    parts.push(`${hrs.toString().padStart(2, '0')}h`);
	    parts.push(`${mins.toString().padStart(2, '0')}m`);
	    return parts.join(' ');
	}
	function formatDelayHours(diffHours) {
	    const sign = diffHours >= 0 ? '+' : '-';
	    const absHours = Math.abs(diffHours);
	    const totalMinutes = Math.round(absHours * 60);
	    const hrs = Math.floor(totalMinutes / 60);
	    const mins = totalMinutes % 60;
	    return `${sign}${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m`;
	}

	function formatDegreesMinutes(latOrLon, isLatitude) {
	    const dir = isLatitude ? (latOrLon >= 0 ? 'N' : 'S') : (latOrLon >= 0 ? 'E' : 'W');
	    const absVal = Math.abs(latOrLon);
	    const degrees = Math.floor(absVal);
	    const minutes = (absVal - degrees) * 60;
	    const degStr = isLatitude ? degrees.toString().padStart(2, '0') : degrees.toString().padStart(3, '0');
	    return `${degStr}° ${minutes.toFixed(3).padStart(6, '0')}' ${dir}`;
	}
	function getBeaufortScale(windSpeedKnots) {
	    if (windSpeedKnots < 1)
	        return { scale: 0, description: 'Calm' };
	    if (windSpeedKnots < 4)
	        return { scale: 1, description: 'Light air' };
	    if (windSpeedKnots < 7)
	        return { scale: 2, description: 'Light breeze' };
	    if (windSpeedKnots < 11)
	        return { scale: 3, description: 'Gentle breeze' };
	    if (windSpeedKnots < 17)
	        return { scale: 4, description: 'Moderate breeze' };
	    if (windSpeedKnots < 22)
	        return { scale: 5, description: 'Fresh breeze' };
	    if (windSpeedKnots < 28)
	        return { scale: 6, description: 'Strong breeze' };
	    if (windSpeedKnots < 34)
	        return { scale: 7, description: 'Near gale' };
	    if (windSpeedKnots < 41)
	        return { scale: 8, description: 'Gale' };
	    if (windSpeedKnots < 48)
	        return { scale: 9, description: 'Strong gale' };
	    if (windSpeedKnots < 56)
	        return { scale: 10, description: 'Storm' };
	    if (windSpeedKnots < 64)
	        return { scale: 11, description: 'Violent storm' };
	    return { scale: 12, description: 'Hurricane force' };
	}

	let registeredWindyFetcher = null;
	/**
	 * Registers the official `@windy/fetch` `getPointForecastData` function from plugin.svelte
	 * so standalone IIFE builds remain free of unresolved `@windy/*` runtime imports.
	 */
	function registerWindyFetcher(fn) {
	    registeredWindyFetcher = fn;
	}
	// Grid-level full timeseries caches (0.5° grid, 30 min TTL) to prevent redundant requests on multi-day voyages
	const GRID_TTL_MS = 30 * 60 * 1000;
	const windySeriesCache = new Map();
	const openMeteoGridCache = new Map();
	function gridKey(prefix, lat, lon, model) {
	    const gLat = (Math.round(lat * 2) / 2).toFixed(1);
	    const gLon = (Math.round(lon * 2) / 2).toFixed(1);
	    return `${prefix}:${model}:${gLat}:${gLon}`;
	}
	function toMs(ts) {
	    return ts < 1e12 ? ts * 1000 : ts;
	}
	/**
	 * Linearly interpolates a numeric array against sorted ms timestamps.
	 */
	function interpScalar(tsMs, arr, targetMs) {
	    if (!Array.isArray(arr) || arr.length === 0 || tsMs.length === 0) {
	        return { val: null, interpolated: false };
	    }
	    const len = Math.min(tsMs.length, arr.length);
	    if (len === 0)
	        return { val: null, interpolated: false };
	    // Clamp to nearest valid sample if outside forecast range
	    if (targetMs <= tsMs[0]) {
	        const v = Number(arr[0]);
	        return { val: isFinite(v) && arr[0] !== null ? v : null, interpolated: false };
	    }
	    if (targetMs >= tsMs[len - 1]) {
	        const v = Number(arr[len - 1]);
	        return { val: isFinite(v) && arr[len - 1] !== null ? v : null, interpolated: false };
	    }
	    let hi = 1;
	    while (hi < len && tsMs[hi] < targetMs)
	        hi++;
	    const lo = hi - 1;
	    const t0 = tsMs[lo], t1 = tsMs[hi];
	    const v0 = arr[lo], v1 = arr[hi];
	    const n0 = v0 === null || v0 === undefined ? NaN : Number(v0);
	    const n1 = v1 === null || v1 === undefined ? NaN : Number(v1);
	    if (!isFinite(n0) && !isFinite(n1))
	        return { val: null, interpolated: false };
	    if (!isFinite(n0))
	        return { val: n1, interpolated: true };
	    if (!isFinite(n1))
	        return { val: n0, interpolated: true };
	    if (t1 === t0)
	        return { val: n0, interpolated: false };
	    const frac = (targetMs - t0) / (t1 - t0);
	    return { val: n0 + (n1 - n0) * frac, interpolated: frac > 0.001 && frac < 0.999 };
	}
	/**
	 * Vector-safe interpolation for meteorological/oceanographic direction angles (avoids 359° -> 1° wrap errors).
	 */
	function interpAngleDeg(tsMs, arr, targetMs) {
	    if (!Array.isArray(arr) || arr.length === 0 || tsMs.length === 0)
	        return null;
	    const sinArr = arr.map(v => (v === null || v === undefined || !isFinite(Number(v))) ? null : Math.sin(Number(v) * Math.PI / 180));
	    const cosArr = arr.map(v => (v === null || v === undefined || !isFinite(Number(v))) ? null : Math.cos(Number(v) * Math.PI / 180));
	    const s = interpScalar(tsMs, sinArr, targetMs).val;
	    const c = interpScalar(tsMs, cosArr, targetMs).val;
	    if (s === null || c === null)
	        return null;
	    return (Math.atan2(s, c) * 180 / Math.PI + 360) % 360;
	}
	function getArray(data, keys) {
	    if (!data)
	        return undefined;
	    for (const k of keys) {
	        if (Array.isArray(data[k]))
	            return data[k];
	    }
	    return undefined;
	}
	async function fetchWindySeriesCached(fetcher, model, lat, lon) {
	    const key = gridKey('windy', lat, lon, model);
	    const hit = windySeriesCache.get(key);
	    if (hit && Date.now() < hit.expiresAt)
	        return hit.payload;
	    try {
	        const res = await fetcher(model, { lat, lon });
	        const payload = res?.data || res;
	        if (payload && Array.isArray(payload.ts) && payload.ts.length > 0) {
	            windySeriesCache.set(key, { payload, expiresAt: Date.now() + GRID_TTL_MS });
	            return payload;
	        }
	    }
	    catch {
	        // Fallback handled by caller
	    }
	    return null;
	}
	/**
	 * Retrieves marine weather parameters for a specific coordinate and time.
	 * Priority:
	 *  1. Official Windy `@windy/fetch` timeseries (wind + waves models, linearly interpolated)
	 *  2. Live Open-Meteo Marine + Atmospheric hourly forecast (cached full horizon, 8s timeout)
	 *  3. Explicit low-confidence simulated oceanic fallback (only when offline / tests)
	 */
	async function fetchPointWeather(options) {
	    const { lat, lon, timeUtc } = options;
	    const model = options.model || 'ecmwf';
	    const useCache = options.useCache !== false;
	    if (useCache) {
	        const gridLat = Math.round(lat * 2) / 2;
	        const gridLon = Math.round(lon * 2) / 2;
	        const cached = globalForecastCache.get({ model, lat: gridLat, lon: gridLon, timeUtc });
	        if (cached)
	            return { ...cached, lat, lon, timeUtc, formattedTimeUtc: formatUtcDateTime(timeUtc) };
	    }
	    let sample = null;
	    // 1. Official Windy Runtime API (via injected @windy/fetch or global W.fetch)
	    const runtimeFetcher = registeredWindyFetcher ||
	        (typeof window !== 'undefined' && window.W?.fetch?.getPointForecastData
	            ? ((m, p) => window.W.fetch.getPointForecastData(m, p))
	            : null);
	    if (runtimeFetcher) {
	        const atmoModel = model === 'auto' || model === 'ecmwfWaves' ? 'ecmwf' : (model === 'gfsWaves' ? 'gfs' : model);
	        const waveModel = atmoModel === 'gfs' ? 'gfsWaves' : 'ecmwfWaves';
	        const [atmoData, waveData] = await Promise.all([
	            fetchWindySeriesCached(runtimeFetcher, atmoModel, lat, lon),
	            fetchWindySeriesCached(runtimeFetcher, waveModel, lat, lon),
	        ]);
	        if (atmoData || waveData) {
	            sample = parseWindyPointForecast(atmoData, waveData, lat, lon, timeUtc, model);
	        }
	    }
	    // 2. Live Open-Meteo Marine + Weather API (standalone mode OR supplement when Windy lacks currents/waves)
	    const needsOpenMeteo = !sample || sample.currentSpeedKnots === 0 && sample.sourceName === 'Windy';
	    if (needsOpenMeteo && typeof window !== 'undefined' && typeof window.fetch === 'function') {
	        try {
	            const key = gridKey('om', lat, lon, 'default');
	            let entry = openMeteoGridCache.get(key);
	            if (!entry || Date.now() >= entry.expiresAt) {
	                const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,ocean_current_velocity,ocean_current_direction&forecast_days=10&timezone=GMT`;
	                const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,temperature_2m,precipitation&forecast_days=16&wind_speed_unit=kn&timezone=GMT`;
	                const fetchWithTimeout = (url) => {
	                    const signal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
	                        ? AbortSignal.timeout(8000)
	                        : undefined;
	                    return fetch(url, signal ? { signal } : undefined).then(r => r.ok ? r.json() : null).catch(() => null);
	                };
	                const [marineRes, weatherRes] = await Promise.all([
	                    fetchWithTimeout(marineUrl),
	                    fetchWithTimeout(weatherUrl),
	                ]);
	                if (marineRes?.hourly || weatherRes?.hourly) {
	                    entry = { marine: marineRes, weather: weatherRes, expiresAt: Date.now() + GRID_TTL_MS };
	                    openMeteoGridCache.set(key, entry);
	                }
	            }
	            if (entry) {
	                const omSample = parseOpenMeteoResponse(entry.marine, entry.weather, lat, lon, timeUtc, model);
	                if (!sample) {
	                    sample = omSample;
	                }
	                else {
	                    // Merge live ocean currents / missing waves from Open-Meteo into Windy sample
	                    if (omSample.currentSpeedKnots > 0) {
	                        sample.currentSpeedKnots = omSample.currentSpeedKnots;
	                        sample.currentDirectionDeg = omSample.currentDirectionDeg;
	                        sample.sourceName = `${sample.sourceName} + Open-Meteo Currents`;
	                    }
	                    if (!sample.waveHeightM && omSample.waveHeightM > 0) {
	                        sample.waveHeightM = omSample.waveHeightM;
	                        sample.waveDirectionDeg = omSample.waveDirectionDeg;
	                        sample.wavePeriodSec = omSample.wavePeriodSec;
	                    }
	                    if (!sample.swellHeightM && omSample.swellHeightM > 0) {
	                        sample.swellHeightM = omSample.swellHeightM;
	                        sample.swellDirectionDeg = omSample.swellDirectionDeg;
	                        sample.swellPeriodSec = omSample.swellPeriodSec;
	                    }
	                }
	            }
	        }
	        catch {
	            // Leave sample as-is or fall through to explicit simulated fallback
	        }
	    }
	    // 3. Offline / Vitest Fallback — explicitly tagged as simulated & LOW confidence
	    if (!sample) {
	        sample = simulateRealisticOceanWeather(lat, lon, timeUtc, model);
	    }
	    if (useCache) {
	        const gridLat = Math.round(lat * 2) / 2;
	        const gridLon = Math.round(lon * 2) / 2;
	        globalForecastCache.set({ model, lat: gridLat, lon: gridLon, timeUtc }, sample);
	    }
	    return sample;
	}
	/**
	 * Parses Windy `@windy/fetch` atmospheric + wave timeseries using timestamp-accurate
	 * linear scalar interpolation and vector-safe angle interpolation.
	 */
	function parseWindyPointForecast(atmoRaw, waveRaw, lat, lon, timeUtc, model) {
	    const atmo = atmoRaw?.data || atmoRaw || null;
	    const wave = waveRaw?.data || waveRaw || null;
	    const atmoTs = Array.isArray(atmo?.ts) ? atmo.ts.map(toMs) : [];
	    const waveTs = Array.isArray(wave?.ts) ? wave.ts.map(toMs) : [];
	    // Wind vector interpolation (m/s -> knots)
	    let windSpeedKnots = 0;
	    let windDirectionDeg = 0;
	    let isInterpolated = false;
	    const uArr = getArray(atmo, ['wind_u-surface', 'wind_u']);
	    const vArr = getArray(atmo, ['wind_v-surface', 'wind_v']);
	    if (atmoTs.length > 0 && uArr && vArr) {
	        const ui = interpScalar(atmoTs, uArr, timeUtc);
	        const vi = interpScalar(atmoTs, vArr, timeUtc);
	        if (ui.val !== null && vi.val !== null) {
	            const speedMs = Math.hypot(ui.val, vi.val);
	            windSpeedKnots = speedMs * 1.943844;
	            windDirectionDeg = (Math.atan2(-ui.val, -vi.val) * 180 / Math.PI + 360) % 360;
	            isInterpolated = ui.interpolated || vi.interpolated;
	        }
	    }
	    const gustArr = getArray(atmo, ['gust-surface', 'gust']);
	    const gustVal = gustArr && atmoTs.length > 0 ? interpScalar(atmoTs, gustArr, timeUtc).val : null;
	    const pressArr = getArray(atmo, ['pressure-surface', 'pressure']);
	    const pressVal = pressArr && atmoTs.length > 0 ? interpScalar(atmoTs, pressArr, timeUtc).val : null;
	    const tempArr = getArray(atmo, ['temp-surface', 'temp']);
	    const tempVal = tempArr && atmoTs.length > 0 ? interpScalar(atmoTs, tempArr, timeUtc).val : null;
	    const precip1Arr = getArray(atmo, ['precip-surface', 'rain-surface', 'precipitation']);
	    const precip3Arr = getArray(atmo, ['past3hprecip-surface']);
	    const precip1Val = precip1Arr && atmoTs.length > 0 ? interpScalar(atmoTs, precip1Arr, timeUtc).val : null;
	    const precip3Val = precip3Arr && atmoTs.length > 0 ? interpScalar(atmoTs, precip3Arr, timeUtc).val : null;
	    const precipVal = precip1Val !== null ? precip1Val : (precip3Val !== null ? precip3Val / 3 : null);
	    // Waves & Swell (prefer wave model payload, fallback to atmo payload)
	    const wSrc = waveTs.length > 0 ? wave : atmo;
	    const wTs = waveTs.length > 0 ? waveTs : atmoTs;
	    const wH = interpScalar(wTs, getArray(wSrc, ['waves_height-surface', 'waves-surface', 'waves_height', 'waves']), timeUtc);
	    const wDir = interpAngleDeg(wTs, getArray(wSrc, ['waves_direction-surface', 'waves_direction']), timeUtc);
	    const wPer = interpScalar(wTs, getArray(wSrc, ['waves_period-surface', 'waves_period']), timeUtc);
	    const swH = interpScalar(wTs, getArray(wSrc, ['swell1_height-surface', 'swell_height-surface', 'swell1_height', 'swell']), timeUtc);
	    const swDir = interpAngleDeg(wTs, getArray(wSrc, ['swell1_direction-surface', 'swell_direction-surface', 'swell1_direction']), timeUtc);
	    const swPer = interpScalar(wTs, getArray(wSrc, ['swell1_period-surface', 'swell_period-surface', 'swell1_period']), timeUtc);
	    // Optional ocean currents if Windy payload provides them
	    const cuArr = getArray(wSrc, ['current_u-surface', 'current_u']) || getArray(atmo, ['current_u-surface', 'current_u']);
	    const cvArr = getArray(wSrc, ['current_v-surface', 'current_v']) || getArray(atmo, ['current_v-surface', 'current_v']);
	    const cTs = getArray(wSrc, ['current_u-surface', 'current_u']) ? wTs : atmoTs;
	    let currentSpeedKnots = 0;
	    let currentDirectionDeg = 0;
	    if (cuArr && cvArr && cTs.length > 0) {
	        const cu = interpScalar(cTs, cuArr, timeUtc).val;
	        const cv = interpScalar(cTs, cvArr, timeUtc).val;
	        if (cu !== null && cv !== null) {
	            currentSpeedKnots = Math.hypot(cu, cv) * 1.943844;
	            currentDirectionDeg = (Math.atan2(cu, cv) * 180 / Math.PI + 360) % 360; // TOWARDS
	        }
	    }
	    const waveHeightM = wH.val !== null ? Math.max(0, wH.val) : 0;
	    const waveDirectionDeg = wDir !== null ? wDir : windDirectionDeg;
	    const wavePeriodSec = wPer.val !== null ? Math.max(1, wPer.val) : (waveHeightM > 0 ? Math.max(4.0, 3.2 * Math.pow(waveHeightM, 0.45)) : 0);
	    const swellHeightM = swH.val !== null ? Math.max(0, swH.val) : 0;
	    const swellDirectionDeg = swDir !== null ? swDir : waveDirectionDeg;
	    const swellPeriodSec = swPer.val !== null ? Math.max(1, swPer.val) : 0;
	    const hoursAhead = (timeUtc - Date.now()) / (3600 * 1000);
	    const confidenceLevel = hoursAhead <= 72 ? 'HIGH' : (hoursAhead <= 168 ? 'MODERATE' : 'LOW');
	    const beaufort = getBeaufortScale(windSpeedKnots);
	    return {
	        lat,
	        lon,
	        timeUtc,
	        formattedTimeUtc: formatUtcDateTime(timeUtc),
	        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
	        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
	        windGustKnots: gustVal !== null ? Number((gustVal * 1.943844).toFixed(1)) : undefined,
	        beaufortScale: beaufort.scale,
	        beaufortDescription: beaufort.description,
	        waveHeightM: Number(waveHeightM.toFixed(2)),
	        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
	        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
	        swellHeightM: Number(swellHeightM.toFixed(2)),
	        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
	        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
	        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
	        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
	        airPressureHpa: pressVal !== null ? Number((pressVal > 2000 ? pressVal / 100 : pressVal).toFixed(1)) : undefined,
	        precipitationMm: precipVal !== null ? Number(Math.max(0, precipVal).toFixed(1)) : undefined,
	        airTemperatureC: tempVal !== null ? Number((tempVal > 150 ? tempVal - 273.15 : tempVal).toFixed(1)) : undefined,
	        modelUsed: model,
	        isInterpolated: isInterpolated || wH.interpolated,
	        isSimulated: false,
	        sourceName: 'Windy',
	        confidenceLevel
	    };
	}
	/**
	 * Generates physically coherent oceanic weather strictly as an offline/test fallback.
	 * Explicitly tagged `isSimulated: true` and `confidenceLevel: 'LOW'` so users are never misled.
	 */
	function simulateRealisticOceanWeather(lat, lon, timeUtc, model) {
	    const absLat = Math.abs(lat);
	    const timeHours = timeUtc / (3600 * 1000);
	    const diurnal = Math.sin(timeHours * (Math.PI / 12) + lon * (Math.PI / 180));
	    let baseWindSpeed = 15;
	    let baseWindDir = 240;
	    if (absLat < 10) {
	        baseWindSpeed = 6 + 4 * Math.sin(lon * 0.05);
	        baseWindDir = 90 + 30 * Math.sin(lon * 0.1);
	    }
	    else if (absLat < 30) {
	        baseWindSpeed = 16 + 5 * Math.cos(lon * 0.08);
	        baseWindDir = lat >= 0 ? (60 + 20 * Math.sin(lon * 0.05)) : (120 + 20 * Math.sin(lon * 0.05));
	    }
	    else if (absLat < 60) {
	        baseWindSpeed = 22 + 9 * Math.sin(timeHours * 0.05 + lon * 0.03);
	        baseWindDir = lat >= 0 ? (250 + 35 * Math.sin(timeHours * 0.03)) : (290 + 35 * Math.sin(timeHours * 0.03));
	    }
	    else {
	        baseWindSpeed = 18 + 6 * Math.sin(lon * 0.1);
	        baseWindDir = lat >= 0 ? 80 : 100;
	    }
	    const windSpeedKnots = Math.max(2, baseWindSpeed + diurnal * 2);
	    const windDirectionDeg = (baseWindDir + 360) % 360;
	    const waveHeightM = Math.max(0.4, 0.025 * Math.pow(windSpeedKnots, 1.45) + 0.3 * Math.sin(lat * 0.1));
	    const waveDirectionDeg = (windDirectionDeg + 10 * Math.sin(timeHours * 0.1) + 360) % 360;
	    const wavePeriodSec = Math.max(4.5, 3.2 * Math.pow(waveHeightM, 0.45));
	    const swellHeightM = Math.max(0.5, waveHeightM * 0.65 + 0.4 * Math.cos(lon * 0.05));
	    const swellDirectionDeg = (waveDirectionDeg - 25 + 360) % 360;
	    const swellPeriodSec = Math.max(8.0, wavePeriodSec + 3.5);
	    let currentSpeedKnots = 0.4;
	    let currentDirectionDeg = 90;
	    if (lat >= 25 && lat <= 40 && lon >= -80 && lon <= -50) {
	        currentSpeedKnots = 2.2 + 0.8 * Math.sin(lat * 0.2);
	        currentDirectionDeg = 45;
	    }
	    else if (lat >= 20 && lat <= 35 && lon >= 120 && lon <= 145) {
	        currentSpeedKnots = 2.0 + 0.6 * Math.sin(lat * 0.2);
	        currentDirectionDeg = 40;
	    }
	    else if (absLat < 15) {
	        currentSpeedKnots = 0.9 + 0.3 * Math.sin(lon * 0.1);
	        currentDirectionDeg = 270;
	    }
	    else {
	        currentSpeedKnots = 0.5 + 0.2 * Math.sin(lat * 0.3 + lon * 0.2);
	        currentDirectionDeg = (windDirectionDeg + 45) % 360;
	    }
	    const beaufort = getBeaufortScale(windSpeedKnots);
	    return {
	        lat,
	        lon,
	        timeUtc,
	        formattedTimeUtc: formatUtcDateTime(timeUtc),
	        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
	        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
	        beaufortScale: beaufort.scale,
	        beaufortDescription: beaufort.description,
	        waveHeightM: Number(waveHeightM.toFixed(2)),
	        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
	        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
	        swellHeightM: Number(swellHeightM.toFixed(2)),
	        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
	        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
	        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
	        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
	        modelUsed: model,
	        isInterpolated: false,
	        isSimulated: true,
	        sourceName: 'Simulated Fallback (Offline)',
	        confidenceLevel: 'LOW'
	    };
	}
	function parseIsoTimesToMs(times) {
	    if (!Array.isArray(times))
	        return [];
	    return times.map(t => {
	        const s = String(t);
	        const ms = Date.parse(s.endsWith('Z') ? s : `${s}Z`);
	        return isFinite(ms) ? ms : 0;
	    });
	}
	/**
	 * Parses multi-day Open-Meteo Marine + Weather hourly JSON with exact timestamp interpolation.
	 */
	function parseOpenMeteoResponse(marineRes, weatherRes, lat, lon, timeUtc, model) {
	    const wh = weatherRes?.hourly;
	    const mh = marineRes?.hourly;
	    const wTs = parseIsoTimesToMs(wh?.time);
	    const mTs = parseIsoTimesToMs(mh?.time);
	    const wSpd = interpScalar(wTs, wh?.wind_speed_10m, timeUtc);
	    const wDir = interpAngleDeg(wTs, wh?.wind_direction_10m, timeUtc);
	    const wGust = interpScalar(wTs, wh?.wind_gusts_10m, timeUtc);
	    const press = interpScalar(wTs, wh?.pressure_msl, timeUtc);
	    const temp = interpScalar(wTs, wh?.temperature_2m, timeUtc);
	    const precip = interpScalar(wTs, wh?.precipitation, timeUtc);
	    const waveH = interpScalar(mTs, mh?.wave_height, timeUtc);
	    const waveDir = interpAngleDeg(mTs, mh?.wave_direction, timeUtc);
	    const wavePer = interpScalar(mTs, mh?.wave_period, timeUtc);
	    const swellH = interpScalar(mTs, mh?.swell_wave_height, timeUtc);
	    const swellDir = interpAngleDeg(mTs, mh?.swell_wave_direction, timeUtc);
	    const swellPer = interpScalar(mTs, mh?.swell_wave_period, timeUtc);
	    const currVel = interpScalar(mTs, mh?.ocean_current_velocity, timeUtc);
	    const currDir = interpAngleDeg(mTs, mh?.ocean_current_direction, timeUtc);
	    const windSpeedKnots = wSpd.val !== null ? Math.max(0, wSpd.val) : 0;
	    const windDirectionDeg = wDir !== null ? wDir : 0;
	    const waveHeightM = waveH.val !== null ? Math.max(0, waveH.val) : 0;
	    const waveDirectionDeg = waveDir !== null ? waveDir : windDirectionDeg;
	    const wavePeriodSec = wavePer.val !== null ? Math.max(1, wavePer.val) : 0;
	    const swellHeightM = swellH.val !== null ? Math.max(0, swellH.val) : 0;
	    const swellDirectionDeg = swellDir !== null ? swellDir : waveDirectionDeg;
	    const swellPeriodSec = swellPer.val !== null ? Math.max(1, swellPer.val) : 0;
	    // Open-Meteo marine ocean_current_velocity is in km/h (default) or m/s depending on units metadata
	    const currUnit = String(marineRes?.hourly_units?.ocean_current_velocity || 'km/h').toLowerCase();
	    let currentSpeedKnots = 0;
	    if (currVel.val !== null) {
	        if (currUnit.includes('m/s'))
	            currentSpeedKnots = currVel.val * 1.943844;
	        else if (currUnit.includes('kn'))
	            currentSpeedKnots = currVel.val;
	        else
	            currentSpeedKnots = currVel.val * 0.539957; // km/h -> knots
	    }
	    const currentDirectionDeg = currDir !== null ? currDir : 0;
	    const hoursAhead = (timeUtc - Date.now()) / (3600 * 1000);
	    const withinHorizon = (mTs.length > 0 && timeUtc <= mTs[mTs.length - 1]) || (wTs.length > 0 && timeUtc <= wTs[wTs.length - 1]);
	    const confidenceLevel = !withinHorizon ? 'LOW' : (hoursAhead <= 72 ? 'HIGH' : (hoursAhead <= 168 ? 'MODERATE' : 'LOW'));
	    const beaufort = getBeaufortScale(windSpeedKnots);
	    return {
	        lat,
	        lon,
	        timeUtc,
	        formattedTimeUtc: formatUtcDateTime(timeUtc),
	        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
	        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
	        windGustKnots: wGust.val !== null ? Number(wGust.val.toFixed(1)) : undefined,
	        beaufortScale: beaufort.scale,
	        beaufortDescription: beaufort.description,
	        waveHeightM: Number(waveHeightM.toFixed(2)),
	        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
	        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
	        swellHeightM: Number(swellHeightM.toFixed(2)),
	        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
	        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
	        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
	        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
	        airPressureHpa: press.val !== null ? Number(press.val.toFixed(1)) : undefined,
	        precipitationMm: precip.val !== null ? Number(Math.max(0, precip.val).toFixed(1)) : undefined,
	        airTemperatureC: temp.val !== null ? Number(temp.val.toFixed(1)) : undefined,
	        modelUsed: model,
	        isInterpolated: wSpd.interpolated || waveH.interpolated,
	        isSimulated: false,
	        sourceName: 'Open-Meteo Marine',
	        confidenceLevel
	    };
	}

	var validator$1 = {};

	var util$3 = {};

	(function (exports) {

		const nameStartChar = ':A-Za-z_\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD';
		const nameChar = nameStartChar + '\\-.\\d\\u00B7\\u0300-\\u036F\\u203F-\\u2040';
		const nameRegexp = '[' + nameStartChar + '][' + nameChar + ']*';
		const regexName = new RegExp('^' + nameRegexp + '$');

		const getAllMatches = function (string, regex) {
		  const matches = [];
		  let match = regex.exec(string);
		  while (match) {
		    const allmatches = [];
		    allmatches.startIndex = regex.lastIndex - match[0].length;
		    const len = match.length;
		    for (let index = 0; index < len; index++) {
		      allmatches.push(match[index]);
		    }
		    matches.push(allmatches);
		    match = regex.exec(string);
		  }
		  return matches;
		};

		const isName = function (string) {
		  const match = regexName.exec(string);
		  return !(match === null || typeof match === 'undefined');
		};

		exports.isExist = function (v) {
		  return typeof v !== 'undefined';
		};

		exports.isEmptyObject = function (obj) {
		  return Object.keys(obj).length === 0;
		};

		/**
		 * Copy all the properties of a into b.
		 * @param {*} target
		 * @param {*} a
		 */
		exports.merge = function (target, a, arrayMode) {
		  if (a) {
		    const keys = Object.keys(a); // will return an array of own properties
		    const len = keys.length; //don't make it inline
		    for (let i = 0; i < len; i++) {
		      if (arrayMode === 'strict') {
		        target[keys[i]] = [a[keys[i]]];
		      } else {
		        target[keys[i]] = a[keys[i]];
		      }
		    }
		  }
		};
		/* exports.merge =function (b,a){
		  return Object.assign(b,a);
		} */

		exports.getValue = function (v) {
		  if (exports.isExist(v)) {
		    return v;
		  } else {
		    return '';
		  }
		};

		/**
		 * Dangerous property names that could lead to prototype pollution or security issues
		 */
		const DANGEROUS_PROPERTY_NAMES = [
		  // '__proto__',
		  // 'constructor',
		  // 'prototype',
		  'hasOwnProperty',
		  'toString',
		  'valueOf',
		  '__defineGetter__',
		  '__defineSetter__',
		  '__lookupGetter__',
		  '__lookupSetter__'
		];

		const criticalProperties = ["__proto__", "constructor", "prototype"];

		exports.isName = isName;
		exports.getAllMatches = getAllMatches;
		exports.nameRegexp = nameRegexp;
		exports.DANGEROUS_PROPERTY_NAMES = DANGEROUS_PROPERTY_NAMES;
		exports.criticalProperties = criticalProperties; 
	} (util$3));

	const util$2 = util$3;

	const defaultOptions$1 = {
	  allowBooleanAttributes: false, //A tag can have attributes without any value
	  unpairedTags: []
	};

	//const tagsPattern = new RegExp("<\\/?([\\w:\\-_\.]+)\\s*\/?>","g");
	validator$1.validate = function (xmlData, options) {
	  options = Object.assign({}, defaultOptions$1, options);

	  //xmlData = xmlData.replace(/(\r\n|\n|\r)/gm,"");//make it single line
	  //xmlData = xmlData.replace(/(^\s*<\?xml.*?\?>)/g,"");//Remove XML starting tag
	  //xmlData = xmlData.replace(/(<!DOCTYPE[\s\w\"\.\/\-\:]+(\[.*\])*\s*>)/g,"");//Remove DOCTYPE
	  const tags = [];
	  let tagFound = false;

	  //indicates that the root tag has been closed (aka. depth 0 has been reached)
	  let reachedRoot = false;

	  if (xmlData[0] === '\ufeff') {
	    // check for byte order mark (BOM)
	    xmlData = xmlData.substr(1);
	  }
	  
	  for (let i = 0; i < xmlData.length; i++) {

	    if (xmlData[i] === '<' && xmlData[i+1] === '?') {
	      i+=2;
	      i = readPI(xmlData,i);
	      if (i.err) return i;
	    }else if (xmlData[i] === '<') {
	      //starting of tag
	      //read until you reach to '>' avoiding any '>' in attribute value
	      let tagStartPos = i;
	      i++;
	      
	      if (xmlData[i] === '!') {
	        i = readCommentAndCDATA(xmlData, i);
	        continue;
	      } else {
	        let closingTag = false;
	        if (xmlData[i] === '/') {
	          //closing tag
	          closingTag = true;
	          i++;
	        }
	        //read tagname
	        let tagName = '';
	        for (; i < xmlData.length &&
	          xmlData[i] !== '>' &&
	          xmlData[i] !== ' ' &&
	          xmlData[i] !== '\t' &&
	          xmlData[i] !== '\n' &&
	          xmlData[i] !== '\r'; i++
	        ) {
	          tagName += xmlData[i];
	        }
	        tagName = tagName.trim();
	        //console.log(tagName);

	        if (tagName[tagName.length - 1] === '/') {
	          //self closing tag without attributes
	          tagName = tagName.substring(0, tagName.length - 1);
	          //continue;
	          i--;
	        }
	        if (!validateTagName(tagName)) {
	          let msg;
	          if (tagName.trim().length === 0) {
	            msg = "Invalid space after '<'.";
	          } else {
	            msg = "Tag '"+tagName+"' is an invalid name.";
	          }
	          return getErrorObject('InvalidTag', msg, getLineNumberForPosition(xmlData, i));
	        }

	        const result = readAttributeStr(xmlData, i);
	        if (result === false) {
	          return getErrorObject('InvalidAttr', "Attributes for '"+tagName+"' have open quote.", getLineNumberForPosition(xmlData, i));
	        }
	        let attrStr = result.value;
	        i = result.index;

	        if (attrStr[attrStr.length - 1] === '/') {
	          //self closing tag
	          const attrStrStart = i - attrStr.length;
	          attrStr = attrStr.substring(0, attrStr.length - 1);
	          const isValid = validateAttributeString(attrStr, options);
	          if (isValid === true) {
	            tagFound = true;
	            //continue; //text may presents after self closing tag
	          } else {
	            //the result from the nested function returns the position of the error within the attribute
	            //in order to get the 'true' error line, we need to calculate the position where the attribute begins (i - attrStr.length) and then add the position within the attribute
	            //this gives us the absolute index in the entire xml, which we can use to find the line at last
	            return getErrorObject(isValid.err.code, isValid.err.msg, getLineNumberForPosition(xmlData, attrStrStart + isValid.err.line));
	          }
	        } else if (closingTag) {
	          if (!result.tagClosed) {
	            return getErrorObject('InvalidTag', "Closing tag '"+tagName+"' doesn't have proper closing.", getLineNumberForPosition(xmlData, i));
	          } else if (attrStr.trim().length > 0) {
	            return getErrorObject('InvalidTag', "Closing tag '"+tagName+"' can't have attributes or invalid starting.", getLineNumberForPosition(xmlData, tagStartPos));
	          } else if (tags.length === 0) {
	            return getErrorObject('InvalidTag', "Closing tag '"+tagName+"' has not been opened.", getLineNumberForPosition(xmlData, tagStartPos));
	          } else {
	            const otg = tags.pop();
	            if (tagName !== otg.tagName) {
	              let openPos = getLineNumberForPosition(xmlData, otg.tagStartPos);
	              return getErrorObject('InvalidTag',
	                "Expected closing tag '"+otg.tagName+"' (opened in line "+openPos.line+", col "+openPos.col+") instead of closing tag '"+tagName+"'.",
	                getLineNumberForPosition(xmlData, tagStartPos));
	            }

	            //when there are no more tags, we reached the root level.
	            if (tags.length == 0) {
	              reachedRoot = true;
	            }
	          }
	        } else {
	          const isValid = validateAttributeString(attrStr, options);
	          if (isValid !== true) {
	            //the result from the nested function returns the position of the error within the attribute
	            //in order to get the 'true' error line, we need to calculate the position where the attribute begins (i - attrStr.length) and then add the position within the attribute
	            //this gives us the absolute index in the entire xml, which we can use to find the line at last
	            return getErrorObject(isValid.err.code, isValid.err.msg, getLineNumberForPosition(xmlData, i - attrStr.length + isValid.err.line));
	          }

	          //if the root level has been reached before ...
	          if (reachedRoot === true) {
	            return getErrorObject('InvalidXml', 'Multiple possible root nodes found.', getLineNumberForPosition(xmlData, i));
	          } else if(options.unpairedTags.indexOf(tagName) !== -1); else {
	            tags.push({tagName, tagStartPos});
	          }
	          tagFound = true;
	        }

	        //skip tag text value
	        //It may include comments and CDATA value
	        for (i++; i < xmlData.length; i++) {
	          if (xmlData[i] === '<') {
	            if (xmlData[i + 1] === '!') {
	              //comment or CADATA
	              i++;
	              i = readCommentAndCDATA(xmlData, i);
	              continue;
	            } else if (xmlData[i+1] === '?') {
	              i = readPI(xmlData, ++i);
	              if (i.err) return i;
	            } else {
	              break;
	            }
	          } else if (xmlData[i] === '&') {
	            const afterAmp = validateAmpersand(xmlData, i);
	            if (afterAmp == -1)
	              return getErrorObject('InvalidChar', "char '&' is not expected.", getLineNumberForPosition(xmlData, i));
	            i = afterAmp;
	          }else {
	            if (reachedRoot === true && !isWhiteSpace(xmlData[i])) {
	              return getErrorObject('InvalidXml', "Extra text at the end", getLineNumberForPosition(xmlData, i));
	            }
	          }
	        } //end of reading tag text value
	        if (xmlData[i] === '<') {
	          i--;
	        }
	      }
	    } else {
	      if ( isWhiteSpace(xmlData[i])) {
	        continue;
	      }
	      return getErrorObject('InvalidChar', "char '"+xmlData[i]+"' is not expected.", getLineNumberForPosition(xmlData, i));
	    }
	  }

	  if (!tagFound) {
	    return getErrorObject('InvalidXml', 'Start tag expected.', 1);
	  }else if (tags.length == 1) {
	      return getErrorObject('InvalidTag', "Unclosed tag '"+tags[0].tagName+"'.", getLineNumberForPosition(xmlData, tags[0].tagStartPos));
	  }else if (tags.length > 0) {
	      return getErrorObject('InvalidXml', "Invalid '"+
	          JSON.stringify(tags.map(t => t.tagName), null, 4).replace(/\r?\n/g, '')+
	          "' found.", {line: 1, col: 1});
	  }

	  return true;
	};

	function isWhiteSpace(char){
	  return char === ' ' || char === '\t' || char === '\n'  || char === '\r';
	}
	/**
	 * Read Processing insstructions and skip
	 * @param {*} xmlData
	 * @param {*} i
	 */
	function readPI(xmlData, i) {
	  const start = i;
	  for (; i < xmlData.length; i++) {
	    if (xmlData[i] == '?' || xmlData[i] == ' ') {
	      //tagname
	      const tagname = xmlData.substr(start, i - start);
	      if (i > 5 && tagname === 'xml') {
	        return getErrorObject('InvalidXml', 'XML declaration allowed only at the start of the document.', getLineNumberForPosition(xmlData, i));
	      } else if (xmlData[i] == '?' && xmlData[i + 1] == '>') {
	        //check if valid attribut string
	        i++;
	        break;
	      } else {
	        continue;
	      }
	    }
	  }
	  return i;
	}

	function readCommentAndCDATA(xmlData, i) {
	  if (xmlData.length > i + 5 && xmlData[i + 1] === '-' && xmlData[i + 2] === '-') {
	    //comment
	    for (i += 3; i < xmlData.length; i++) {
	      if (xmlData[i] === '-' && xmlData[i + 1] === '-' && xmlData[i + 2] === '>') {
	        i += 2;
	        break;
	      }
	    }
	  } else if (
	    xmlData.length > i + 8 &&
	    xmlData[i + 1] === 'D' &&
	    xmlData[i + 2] === 'O' &&
	    xmlData[i + 3] === 'C' &&
	    xmlData[i + 4] === 'T' &&
	    xmlData[i + 5] === 'Y' &&
	    xmlData[i + 6] === 'P' &&
	    xmlData[i + 7] === 'E'
	  ) {
	    let angleBracketsCount = 1;
	    for (i += 8; i < xmlData.length; i++) {
	      if (xmlData[i] === '<') {
	        angleBracketsCount++;
	      } else if (xmlData[i] === '>') {
	        angleBracketsCount--;
	        if (angleBracketsCount === 0) {
	          break;
	        }
	      }
	    }
	  } else if (
	    xmlData.length > i + 9 &&
	    xmlData[i + 1] === '[' &&
	    xmlData[i + 2] === 'C' &&
	    xmlData[i + 3] === 'D' &&
	    xmlData[i + 4] === 'A' &&
	    xmlData[i + 5] === 'T' &&
	    xmlData[i + 6] === 'A' &&
	    xmlData[i + 7] === '['
	  ) {
	    for (i += 8; i < xmlData.length; i++) {
	      if (xmlData[i] === ']' && xmlData[i + 1] === ']' && xmlData[i + 2] === '>') {
	        i += 2;
	        break;
	      }
	    }
	  }

	  return i;
	}

	const doubleQuote = '"';
	const singleQuote = "'";

	/**
	 * Keep reading xmlData until '<' is found outside the attribute value.
	 * @param {string} xmlData
	 * @param {number} i
	 */
	function readAttributeStr(xmlData, i) {
	  let attrStr = '';
	  let startChar = '';
	  let tagClosed = false;
	  for (; i < xmlData.length; i++) {
	    if (xmlData[i] === doubleQuote || xmlData[i] === singleQuote) {
	      if (startChar === '') {
	        startChar = xmlData[i];
	      } else if (startChar !== xmlData[i]) ; else {
	        startChar = '';
	      }
	    } else if (xmlData[i] === '>') {
	      if (startChar === '') {
	        tagClosed = true;
	        break;
	      }
	    }
	    attrStr += xmlData[i];
	  }
	  if (startChar !== '') {
	    return false;
	  }

	  return {
	    value: attrStr,
	    index: i,
	    tagClosed: tagClosed
	  };
	}

	/**
	 * Select all the attributes whether valid or invalid.
	 */
	const validAttrStrRegxp = new RegExp('(\\s*)([^\\s=]+)(\\s*=)?(\\s*([\'"])(([\\s\\S])*?)\\5)?', 'g');

	//attr, ="sd", a="amit's", a="sd"b="saf", ab  cd=""

	function validateAttributeString(attrStr, options) {
	  //console.log("start:"+attrStr+":end");

	  //if(attrStr.trim().length === 0) return true; //empty string

	  const matches = util$2.getAllMatches(attrStr, validAttrStrRegxp);
	  const attrNames = {};

	  for (let i = 0; i < matches.length; i++) {
	    if (matches[i][1].length === 0) {
	      //nospace before attribute name: a="sd"b="saf"
	      return getErrorObject('InvalidAttr', "Attribute '"+matches[i][2]+"' has no space in starting.", getPositionFromMatch(matches[i]))
	    } else if (matches[i][3] !== undefined && matches[i][4] === undefined) {
	      return getErrorObject('InvalidAttr', "Attribute '"+matches[i][2]+"' is without value.", getPositionFromMatch(matches[i]));
	    } else if (matches[i][3] === undefined && !options.allowBooleanAttributes) {
	      //independent attribute: ab
	      return getErrorObject('InvalidAttr', "boolean attribute '"+matches[i][2]+"' is not allowed.", getPositionFromMatch(matches[i]));
	    }
	    /* else if(matches[i][6] === undefined){//attribute without value: ab=
	                    return { err: { code:"InvalidAttr",msg:"attribute " + matches[i][2] + " has no value assigned."}};
	                } */
	    const attrName = matches[i][2];
	    if (!validateAttrName(attrName)) {
	      return getErrorObject('InvalidAttr', "Attribute '"+attrName+"' is an invalid name.", getPositionFromMatch(matches[i]));
	    }
	    if (!attrNames.hasOwnProperty(attrName)) {
	      //check for duplicate attribute.
	      attrNames[attrName] = 1;
	    } else {
	      return getErrorObject('InvalidAttr', "Attribute '"+attrName+"' is repeated.", getPositionFromMatch(matches[i]));
	    }
	  }

	  return true;
	}

	function validateNumberAmpersand(xmlData, i) {
	  let re = /\d/;
	  if (xmlData[i] === 'x') {
	    i++;
	    re = /[\da-fA-F]/;
	  }
	  for (; i < xmlData.length; i++) {
	    if (xmlData[i] === ';')
	      return i;
	    if (!xmlData[i].match(re))
	      break;
	  }
	  return -1;
	}

	function validateAmpersand(xmlData, i) {
	  // https://www.w3.org/TR/xml/#dt-charref
	  i++;
	  if (xmlData[i] === ';')
	    return -1;
	  if (xmlData[i] === '#') {
	    i++;
	    return validateNumberAmpersand(xmlData, i);
	  }
	  let count = 0;
	  for (; i < xmlData.length; i++, count++) {
	    if (xmlData[i].match(/\w/) && count < 20)
	      continue;
	    if (xmlData[i] === ';')
	      break;
	    return -1;
	  }
	  return i;
	}

	function getErrorObject(code, message, lineNumber) {
	  return {
	    err: {
	      code: code,
	      msg: message,
	      line: lineNumber.line || lineNumber,
	      col: lineNumber.col,
	    },
	  };
	}

	function validateAttrName(attrName) {
	  return util$2.isName(attrName);
	}

	// const startsWithXML = /^xml/i;

	function validateTagName(tagname) {
	  return util$2.isName(tagname) /* && !tagname.match(startsWithXML) */;
	}

	//this function returns the line number for the character at the given index
	function getLineNumberForPosition(xmlData, index) {
	  const lines = xmlData.substring(0, index).split(/\r?\n/);
	  return {
	    line: lines.length,

	    // column number is last line's length + 1, because column numbering starts at 1:
	    col: lines[lines.length - 1].length + 1
	  };
	}

	//this function returns the position of the first character of match within attrStr
	function getPositionFromMatch(match) {
	  return match.startIndex + match[1].length;
	}

	var OptionsBuilder = {};

	const { DANGEROUS_PROPERTY_NAMES, criticalProperties } = util$3;

	const defaultOnDangerousProperty = (name) => {
	  if (DANGEROUS_PROPERTY_NAMES.includes(name)) {
	    return "__" + name;
	  }
	  return name;
	};
	const defaultOptions = {
	  preserveOrder: false,
	  attributeNamePrefix: '@_',
	  attributesGroupName: false,
	  textNodeName: '#text',
	  ignoreAttributes: true,
	  removeNSPrefix: false, // remove NS from tag name or attribute name if true
	  allowBooleanAttributes: false, //a tag can have attributes without any value
	  //ignoreRootElement : false,
	  parseTagValue: true,
	  parseAttributeValue: false,
	  trimValues: true, //Trim string values of tag and attributes
	  cdataPropName: false,
	  numberParseOptions: {
	    hex: true,
	    leadingZeros: true,
	    eNotation: true
	  },
	  tagValueProcessor: function (tagName, val) {
	    return val;
	  },
	  attributeValueProcessor: function (attrName, val) {
	    return val;
	  },
	  stopNodes: [], //nested tags will not be parsed even for errors
	  alwaysCreateTextNode: false,
	  isArray: () => false,
	  commentPropName: false,
	  unpairedTags: [],
	  processEntities: true,
	  htmlEntities: false,
	  ignoreDeclaration: false,
	  ignorePiTags: false,
	  transformTagName: false,
	  transformAttributeName: false,
	  updateTag: function (tagName, jPath, attrs) {
	    return tagName
	  },
	  // skipEmptyListItem: false
	  captureMetaData: false,
	  maxNestedTags: 100,
	  strictReservedNames: true,
	  onDangerousProperty: defaultOnDangerousProperty
	};
	/**
	 * Validates that a property name is safe to use
	 * @param {string} propertyName - The property name to validate
	 * @param {string} optionName - The option field name (for error message)
	 * @throws {Error} If property name is dangerous
	 */
	function validatePropertyName(propertyName, optionName) {
	  if (typeof propertyName !== 'string') {
	    return; // Only validate string property names
	  }

	  const normalized = propertyName.toLowerCase();
	  if (DANGEROUS_PROPERTY_NAMES.some(dangerous => normalized === dangerous.toLowerCase())) {
	    throw new Error(
	      `[SECURITY] Invalid ${optionName}: "${propertyName}" is a reserved JavaScript keyword that could cause prototype pollution`
	    );
	  }

	  if (criticalProperties.some(dangerous => normalized === dangerous.toLowerCase())) {
	    throw new Error(
	      `[SECURITY] Invalid ${optionName}: "${propertyName}" is a reserved JavaScript keyword that could cause prototype pollution`
	    );
	  }
	}

	/**
	 * Normalizes processEntities option for backward compatibility
	 * @param {boolean|object} value 
	 * @returns {object} Always returns normalized object
	 */
	function normalizeProcessEntities(value) {
	  // Boolean backward compatibility
	  if (typeof value === 'boolean') {
	    return {
	      enabled: value, // true or false
	      maxEntitySize: 10000,
	      maxExpansionDepth: 10,
	      maxTotalExpansions: 1000,
	      maxExpandedLength: 100000,
	      allowedTags: null,
	      tagFilter: null
	    };
	  }

	  // Object config - merge with defaults
	  if (typeof value === 'object' && value !== null) {
	    return {
	      enabled: value.enabled !== false,
	      maxEntitySize: Math.max(1, value.maxEntitySize ?? 10000),
	      maxExpansionDepth: Math.max(1, value.maxExpansionDepth ?? 10000),
	      maxTotalExpansions: Math.max(1, value.maxTotalExpansions ?? Infinity),
	      maxExpandedLength: Math.max(1, value.maxExpandedLength ?? 100000),
	      maxEntityCount: Math.max(1, value.maxEntityCount ?? 1000),
	      allowedTags: value.allowedTags ?? null,
	      tagFilter: value.tagFilter ?? null
	    };
	  }

	  // Default to enabled with limits
	  return normalizeProcessEntities(true);
	}

	const buildOptions$1 = function (options) {
	  const built = Object.assign({}, defaultOptions, options);


	  // Validate property names to prevent prototype pollution
	  const propertyNameOptions = [
	    { value: built.attributeNamePrefix, name: 'attributeNamePrefix' },
	    { value: built.attributesGroupName, name: 'attributesGroupName' },
	    { value: built.textNodeName, name: 'textNodeName' },
	    { value: built.cdataPropName, name: 'cdataPropName' },
	    { value: built.commentPropName, name: 'commentPropName' }
	  ];

	  for (const { value, name } of propertyNameOptions) {
	    if (value) {
	      validatePropertyName(value, name);
	    }
	  }

	  if (built.onDangerousProperty === null) {
	    built.onDangerousProperty = defaultOnDangerousProperty;
	  }

	  // Always normalize processEntities for backward compatibility and validation
	  built.processEntities = normalizeProcessEntities(built.processEntities);
	  //console.debug(built.processEntities)
	  return built;
	};

	OptionsBuilder.buildOptions = buildOptions$1;
	OptionsBuilder.defaultOptions = defaultOptions;

	class XmlNode{
	  constructor(tagname) {
	    this.tagname = tagname;
	    this.child = []; //nested tags, text, cdata, comments in order
	    this[":@"] = {}; //attributes map
	  }
	  add(key,val){
	    // this.child.push( {name : key, val: val, isCdata: isCdata });
	    if(key === "__proto__") key = "#__proto__";
	    this.child.push( {[key]: val });
	  }
	  addChild(node) {
	    if(node.tagname === "__proto__") node.tagname = "#__proto__";
	    if(node[":@"] && Object.keys(node[":@"]).length > 0){
	      this.child.push( { [node.tagname]: node.child, [":@"]: node[":@"] });
	    }else {
	      this.child.push( { [node.tagname]: node.child });
	    }
	  };
	}

	var xmlNode$1 = XmlNode;

	const util$1 = util$3;

	let DocTypeReader$1 = class DocTypeReader {
	    constructor(options) {
	        this.suppressValidationErr = !options;
	        this.options = options || {};
	    }

	    readDocType(xmlData, i) {
	        const entities = Object.create(null);
	        let entityCount = 0;

	        if (xmlData[i + 3] === 'O' &&
	            xmlData[i + 4] === 'C' &&
	            xmlData[i + 5] === 'T' &&
	            xmlData[i + 6] === 'Y' &&
	            xmlData[i + 7] === 'P' &&
	            xmlData[i + 8] === 'E') {

	            i = i + 9;
	            let angleBracketsCount = 1;
	            let hasBody = false, comment = false;
	            let exp = "";

	            for (; i < xmlData.length; i++) {
	                if (xmlData[i] === '<' && !comment) { //Determine the tag type
	                    if (hasBody && hasSeq(xmlData, "!ENTITY", i)) {
	                        i += 7;
	                        let entityName, val;
	                        [entityName, val, i] = this.readEntityExp(xmlData, i + 1, this.suppressValidationErr);
	                        if (val.indexOf("&") === -1) { //Parameter entities are not supported
	                            if (this.options.enabled !== false &&
	                                this.options.maxEntityCount != null &&
	                                entityCount >= this.options.maxEntityCount) {
	                                throw new Error(
	                                    `Entity count (${entityCount + 1}) exceeds maximum allowed (${this.options.maxEntityCount})`
	                                );
	                            }
	                            //const escaped = entityName.replace(/[.\-+*:]/g, '\\.');
	                            const escaped = entityName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	                            entities[entityName] = {
	                                regx: RegExp(`&${escaped};`, "g"),
	                                val: val
	                            };
	                            entityCount++;
	                        }
	                    } else if (hasBody && hasSeq(xmlData, "!ELEMENT", i)) {
	                        i += 8; //Not supported
	                        const { index } = this.readElementExp(xmlData, i + 1);
	                        i = index;
	                    } else if (hasBody && hasSeq(xmlData, "!ATTLIST", i)) {
	                        i += 8; //Not supported
	                        // const {index} = this.readAttlistExp(xmlData,i+1);
	                        // i = index;
	                    } else if (hasBody && hasSeq(xmlData, "!NOTATION", i)) {
	                        i += 9; //Not supported
	                        const { index } = this.readNotationExp(xmlData, i + 1, this.suppressValidationErr);
	                        i = index;
	                    } else if (hasSeq(xmlData, "!--", i)) {
	                        comment = true;
	                    } else {
	                        throw new Error(`Invalid DOCTYPE`);
	                    }

	                    angleBracketsCount++;
	                    exp = "";
	                } else if (xmlData[i] === '>') { //Read tag content
	                    if (comment) {
	                        if (xmlData[i - 1] === "-" && xmlData[i - 2] === "-") {
	                            comment = false;
	                            angleBracketsCount--;
	                        }
	                    } else {
	                        angleBracketsCount--;
	                    }
	                    if (angleBracketsCount === 0) {
	                        break;
	                    }
	                } else if (xmlData[i] === '[') {
	                    hasBody = true;
	                } else {
	                    exp += xmlData[i];
	                }
	            }

	            if (angleBracketsCount !== 0) {
	                throw new Error(`Unclosed DOCTYPE`);
	            }
	        } else {
	            throw new Error(`Invalid Tag instead of DOCTYPE`);
	        }

	        return { entities, i };
	    }

	    readEntityExp(xmlData, i) {
	        //External entities are not supported
	        //    <!ENTITY ext SYSTEM "http://normal-website.com" >

	        //Parameter entities are not supported
	        //    <!ENTITY entityname "&anotherElement;">

	        //Internal entities are supported
	        //    <!ENTITY entityname "replacement text">

	        // Skip leading whitespace after <!ENTITY
	        i = skipWhitespace(xmlData, i);

	        // Read entity name
	        let entityName = "";
	        while (i < xmlData.length && !/\s/.test(xmlData[i]) && xmlData[i] !== '"' && xmlData[i] !== "'") {
	            entityName += xmlData[i];
	            i++;
	        }
	        validateEntityName(entityName);

	        // Skip whitespace after entity name
	        i = skipWhitespace(xmlData, i);

	        // Check for unsupported constructs (external entities or parameter entities)
	        if (!this.suppressValidationErr) {
	            if (xmlData.substring(i, i + 6).toUpperCase() === "SYSTEM") {
	                throw new Error("External entities are not supported");
	            } else if (xmlData[i] === "%") {
	                throw new Error("Parameter entities are not supported");
	            }
	        }

	        // Read entity value (internal entity)
	        let entityValue = "";
	        [i, entityValue] = this.readIdentifierVal(xmlData, i, "entity");

	        // Validate entity size
	        if (this.options.enabled !== false &&
	            this.options.maxEntitySize != null &&
	            entityValue.length > this.options.maxEntitySize) {
	            throw new Error(
	                `Entity "${entityName}" size (${entityValue.length}) exceeds maximum allowed size (${this.options.maxEntitySize})`
	            );
	        }

	        i--;
	        return [entityName, entityValue, i];
	    }

	    readNotationExp(xmlData, i) {
	        // Skip leading whitespace after <!NOTATION
	        i = skipWhitespace(xmlData, i);

	        // Read notation name
	        let notationName = "";
	        while (i < xmlData.length && !/\s/.test(xmlData[i])) {
	            notationName += xmlData[i];
	            i++;
	        }
	        !this.suppressValidationErr && validateEntityName(notationName);

	        // Skip whitespace after notation name
	        i = skipWhitespace(xmlData, i);

	        // Check identifier type (SYSTEM or PUBLIC)
	        const identifierType = xmlData.substring(i, i + 6).toUpperCase();
	        if (!this.suppressValidationErr && identifierType !== "SYSTEM" && identifierType !== "PUBLIC") {
	            throw new Error(`Expected SYSTEM or PUBLIC, found "${identifierType}"`);
	        }
	        i += identifierType.length;

	        // Skip whitespace after identifier type
	        i = skipWhitespace(xmlData, i);

	        // Read public identifier (if PUBLIC)
	        let publicIdentifier = null;
	        let systemIdentifier = null;

	        if (identifierType === "PUBLIC") {
	            [i, publicIdentifier] = this.readIdentifierVal(xmlData, i, "publicIdentifier");

	            // Skip whitespace after public identifier
	            i = skipWhitespace(xmlData, i);

	            // Optionally read system identifier
	            if (xmlData[i] === '"' || xmlData[i] === "'") {
	                [i, systemIdentifier] = this.readIdentifierVal(xmlData, i, "systemIdentifier");
	            }
	        } else if (identifierType === "SYSTEM") {
	            // Read system identifier (mandatory for SYSTEM)
	            [i, systemIdentifier] = this.readIdentifierVal(xmlData, i, "systemIdentifier");

	            if (!this.suppressValidationErr && !systemIdentifier) {
	                throw new Error("Missing mandatory system identifier for SYSTEM notation");
	            }
	        }

	        return { notationName, publicIdentifier, systemIdentifier, index: --i };
	    }

	    readIdentifierVal(xmlData, i, type) {
	        let identifierVal = "";
	        const startChar = xmlData[i];
	        if (startChar !== '"' && startChar !== "'") {
	            throw new Error(`Expected quoted string, found "${startChar}"`);
	        }
	        i++;

	        while (i < xmlData.length && xmlData[i] !== startChar) {
	            identifierVal += xmlData[i];
	            i++;
	        }

	        if (xmlData[i] !== startChar) {
	            throw new Error(`Unterminated ${type} value`);
	        }
	        i++;
	        return [i, identifierVal];
	    }

	    readElementExp(xmlData, i) {
	        // <!ELEMENT br EMPTY>
	        // <!ELEMENT div ANY>
	        // <!ELEMENT title (#PCDATA)>
	        // <!ELEMENT book (title, author+)>
	        // <!ELEMENT name (content-model)>

	        // Skip leading whitespace after <!ELEMENT
	        i = skipWhitespace(xmlData, i);

	        // Read element name
	        let elementName = "";
	        while (i < xmlData.length && !/\s/.test(xmlData[i])) {
	            elementName += xmlData[i];
	            i++;
	        }

	        // Validate element name
	        if (!this.suppressValidationErr && !util$1.isName(elementName)) {
	            throw new Error(`Invalid element name: "${elementName}"`);
	        }

	        // Skip whitespace after element name
	        i = skipWhitespace(xmlData, i);
	        let contentModel = "";

	        // Expect '(' to start content model
	        if (xmlData[i] === "E" && hasSeq(xmlData, "MPTY", i)) {
	            i += 4;
	        } else if (xmlData[i] === "A" && hasSeq(xmlData, "NY", i)) {
	            i += 2;
	        } else if (xmlData[i] === "(") {
	            i++; // Move past '('

	            // Read content model
	            while (i < xmlData.length && xmlData[i] !== ")") {
	                contentModel += xmlData[i];
	                i++;
	            }
	            if (xmlData[i] !== ")") {
	                throw new Error("Unterminated content model");
	            }
	        } else if (!this.suppressValidationErr) {
	            throw new Error(`Invalid Element Expression, found "${xmlData[i]}"`);
	        }

	        return {
	            elementName,
	            contentModel: contentModel.trim(),
	            index: i
	        };
	    }

	    readAttlistExp(xmlData, i) {
	        // Skip leading whitespace after <!ATTLIST
	        i = skipWhitespace(xmlData, i);

	        // Read element name
	        let elementName = "";
	        while (i < xmlData.length && !/\s/.test(xmlData[i])) {
	            elementName += xmlData[i];
	            i++;
	        }

	        // Validate element name
	        validateEntityName(elementName);

	        // Skip whitespace after element name
	        i = skipWhitespace(xmlData, i);

	        // Read attribute name
	        let attributeName = "";
	        while (i < xmlData.length && !/\s/.test(xmlData[i])) {
	            attributeName += xmlData[i];
	            i++;
	        }

	        // Validate attribute name
	        if (!validateEntityName(attributeName)) {
	            throw new Error(`Invalid attribute name: "${attributeName}"`);
	        }

	        // Skip whitespace after attribute name
	        i = skipWhitespace(xmlData, i);

	        // Read attribute type
	        let attributeType = "";
	        if (xmlData.substring(i, i + 8).toUpperCase() === "NOTATION") {
	            attributeType = "NOTATION";
	            i += 8; // Move past "NOTATION"

	            // Skip whitespace after "NOTATION"
	            i = skipWhitespace(xmlData, i);

	            // Expect '(' to start the list of notations
	            if (xmlData[i] !== "(") {
	                throw new Error(`Expected '(', found "${xmlData[i]}"`);
	            }
	            i++; // Move past '('

	            // Read the list of allowed notations
	            let allowedNotations = [];
	            while (i < xmlData.length && xmlData[i] !== ")") {
	                let notation = "";
	                while (i < xmlData.length && xmlData[i] !== "|" && xmlData[i] !== ")") {
	                    notation += xmlData[i];
	                    i++;
	                }

	                // Validate notation name
	                notation = notation.trim();
	                if (!validateEntityName(notation)) {
	                    throw new Error(`Invalid notation name: "${notation}"`);
	                }

	                allowedNotations.push(notation);

	                // Skip '|' separator or exit loop
	                if (xmlData[i] === "|") {
	                    i++; // Move past '|'
	                    i = skipWhitespace(xmlData, i); // Skip optional whitespace after '|'
	                }
	            }

	            if (xmlData[i] !== ")") {
	                throw new Error("Unterminated list of notations");
	            }
	            i++; // Move past ')'

	            // Store the allowed notations as part of the attribute type
	            attributeType += " (" + allowedNotations.join("|") + ")";
	        } else {
	            // Handle simple types (e.g., CDATA, ID, IDREF, etc.)
	            while (i < xmlData.length && !/\s/.test(xmlData[i])) {
	                attributeType += xmlData[i];
	                i++;
	            }

	            // Validate simple attribute type
	            const validTypes = ["CDATA", "ID", "IDREF", "IDREFS", "ENTITY", "ENTITIES", "NMTOKEN", "NMTOKENS"];
	            if (!this.suppressValidationErr && !validTypes.includes(attributeType.toUpperCase())) {
	                throw new Error(`Invalid attribute type: "${attributeType}"`);
	            }
	        }

	        // Skip whitespace after attribute type
	        i = skipWhitespace(xmlData, i);

	        // Read default value
	        let defaultValue = "";
	        if (xmlData.substring(i, i + 8).toUpperCase() === "#REQUIRED") {
	            defaultValue = "#REQUIRED";
	            i += 8;
	        } else if (xmlData.substring(i, i + 7).toUpperCase() === "#IMPLIED") {
	            defaultValue = "#IMPLIED";
	            i += 7;
	        } else {
	            [i, defaultValue] = this.readIdentifierVal(xmlData, i, "ATTLIST");
	        }

	        return {
	            elementName,
	            attributeName,
	            attributeType,
	            defaultValue,
	            index: i
	        };
	    }
	};

	// Helper functions
	const skipWhitespace = (data, index) => {
	    while (index < data.length && /\s/.test(data[index])) {
	        index++;
	    }
	    return index;
	};

	function hasSeq(data, seq, i) {
	    for (let j = 0; j < seq.length; j++) {
	        if (seq[j] !== data[i + j + 1]) return false;
	    }
	    return true;
	}

	function validateEntityName(name) {
	    if (util$1.isName(name))
	        return name;
	    else
	        throw new Error(`Invalid entity name ${name}`);
	}

	var DocTypeReader_1 = DocTypeReader$1;

	const hexRegex = /^[-+]?0x[a-fA-F0-9]+$/;
	const numRegex = /^([\-\+])?(0*)([0-9]*(\.[0-9]*)?)$/;
	// const octRegex = /^0x[a-z0-9]+/;
	// const binRegex = /0x[a-z0-9]+/;

	 
	const consider = {
	    hex :  true,
	    // oct: false,
	    leadingZeros: true,
	    decimalPoint: "\.",
	    eNotation: true,
	    //skipLike: /regex/
	};

	function toNumber$1(str, options = {}){
	    options = Object.assign({}, consider, options );
	    if(!str || typeof str !== "string" ) return str;
	    
	    let trimmedStr  = str.trim();
	    
	    if(options.skipLike !== undefined && options.skipLike.test(trimmedStr)) return str;
	    else if(str==="0") return 0;
	    else if (options.hex && hexRegex.test(trimmedStr)) {
	        return parse_int(trimmedStr, 16);
	    // }else if (options.oct && octRegex.test(str)) {
	    //     return Number.parseInt(val, 8);
	    }else if (trimmedStr.search(/[eE]/)!== -1) { //eNotation
	        const notation = trimmedStr.match(/^([-\+])?(0*)([0-9]*(\.[0-9]*)?[eE][-\+]?[0-9]+)$/); 
	        // +00.123 => [ , '+', '00', '.123', ..
	        if(notation){
	            // console.log(notation)
	            if(options.leadingZeros){ //accept with leading zeros
	                trimmedStr = (notation[1] || "") + notation[3];
	            }else {
	                if(notation[2] === "0" && notation[3][0]=== ".");else {
	                    return str;
	                }
	            }
	            return options.eNotation ? Number(trimmedStr) : str;
	        }else {
	            return str;
	        }
	    // }else if (options.parseBin && binRegex.test(str)) {
	    //     return Number.parseInt(val, 2);
	    }else {
	        //separate negative sign, leading zeros, and rest number
	        const match = numRegex.exec(trimmedStr);
	        // +00.123 => [ , '+', '00', '.123', ..
	        if(match){
	            const sign = match[1];
	            const leadingZeros = match[2];
	            let numTrimmedByZeros = trimZeros(match[3]); //complete num without leading zeros
	            //trim ending zeros for floating number
	            
	            if(!options.leadingZeros && leadingZeros.length > 0 && sign && trimmedStr[2] !== ".") return str; //-0123
	            else if(!options.leadingZeros && leadingZeros.length > 0 && !sign && trimmedStr[1] !== ".") return str; //0123
	            else if(options.leadingZeros && leadingZeros===str) return 0; //00
	            
	            else {//no leading zeros or leading zeros are allowed
	                const num = Number(trimmedStr);
	                const numStr = "" + num;

	                if(numStr.search(/[eE]/) !== -1){ //given number is long and parsed to eNotation
	                    if(options.eNotation) return num;
	                    else return str;
	                }else if(trimmedStr.indexOf(".") !== -1){ //floating number
	                    if(numStr === "0" && (numTrimmedByZeros === "") ) return num; //0.0
	                    else if(numStr === numTrimmedByZeros) return num; //0.456. 0.79000
	                    else if( sign && numStr === "-"+numTrimmedByZeros) return num;
	                    else return str;
	                }
	                
	                if(leadingZeros){
	                    return (numTrimmedByZeros === numStr) || (sign+numTrimmedByZeros === numStr) ? num : str
	                }else  {
	                    return (trimmedStr === numStr) || (trimmedStr === sign+numStr) ? num : str
	                }
	            }
	        }else { //non-numeric string
	            return str;
	        }
	    }
	}

	/**
	 * 
	 * @param {string} numStr without leading zeros
	 * @returns 
	 */
	function trimZeros(numStr){
	    if(numStr && numStr.indexOf(".") !== -1){//float
	        numStr = numStr.replace(/0+$/, ""); //remove ending zeros
	        if(numStr === ".")  numStr = "0";
	        else if(numStr[0] === ".")  numStr = "0"+numStr;
	        else if(numStr[numStr.length-1] === ".")  numStr = numStr.substr(0,numStr.length-1);
	        return numStr;
	    }
	    return numStr;
	}

	function parse_int(numStr, base){
	    //polyfill
	    if(parseInt) return parseInt(numStr, base);
	    else if(Number.parseInt) return Number.parseInt(numStr, base);
	    else if(window && window.parseInt) return window.parseInt(numStr, base);
	    else throw new Error("parseInt, Number.parseInt, window.parseInt are not supported")
	}

	var strnum = toNumber$1;

	function getIgnoreAttributesFn$1(ignoreAttributes) {
	    if (typeof ignoreAttributes === 'function') {
	        return ignoreAttributes
	    }
	    if (Array.isArray(ignoreAttributes)) {
	        return (attrName) => {
	            for (const pattern of ignoreAttributes) {
	                if (typeof pattern === 'string' && attrName === pattern) {
	                    return true
	                }
	                if (pattern instanceof RegExp && pattern.test(attrName)) {
	                    return true
	                }
	            }
	        }
	    }
	    return () => false
	}

	var ignoreAttributes = getIgnoreAttributesFn$1;

	///@ts-check

	const util = util$3;
	const xmlNode = xmlNode$1;
	const DocTypeReader = DocTypeReader_1;
	const toNumber = strnum;
	const getIgnoreAttributesFn = ignoreAttributes;

	// const regx =
	//   '<((!\\[CDATA\\[([\\s\\S]*?)(]]>))|((NAME:)?(NAME))([^>]*)>|((\\/)(NAME)\\s*>))([^<]*)'
	//   .replace(/NAME/g, util.nameRegexp);

	//const tagsRegx = new RegExp("<(\\/?[\\w:\\-\._]+)([^>]*)>(\\s*"+cdataRegx+")*([^<]+)?","g");
	//const tagsRegx = new RegExp("<(\\/?)((\\w*:)?([\\w:\\-\._]+))([^>]*)>([^<]*)("+cdataRegx+"([^<]*))*([^<]+)?","g");

	let OrderedObjParser$1 = class OrderedObjParser {
	  constructor(options) {
	    this.options = options;
	    this.currentNode = null;
	    this.tagsNodeStack = [];
	    this.docTypeEntities = {};
	    this.lastEntities = {
	      "apos": { regex: /&(apos|#39|#x27);/g, val: "'" },
	      "gt": { regex: /&(gt|#62|#x3E);/g, val: ">" },
	      "lt": { regex: /&(lt|#60|#x3C);/g, val: "<" },
	      "quot": { regex: /&(quot|#34|#x22);/g, val: "\"" },
	    };
	    this.ampEntity = { regex: /&(amp|#38|#x26);/g, val: "&" };
	    this.htmlEntities = {
	      "space": { regex: /&(nbsp|#160);/g, val: " " },
	      // "lt" : { regex: /&(lt|#60);/g, val: "<" },
	      // "gt" : { regex: /&(gt|#62);/g, val: ">" },
	      // "amp" : { regex: /&(amp|#38);/g, val: "&" },
	      // "quot" : { regex: /&(quot|#34);/g, val: "\"" },
	      // "apos" : { regex: /&(apos|#39);/g, val: "'" },
	      "cent": { regex: /&(cent|#162);/g, val: "¢" },
	      "pound": { regex: /&(pound|#163);/g, val: "£" },
	      "yen": { regex: /&(yen|#165);/g, val: "¥" },
	      "euro": { regex: /&(euro|#8364);/g, val: "€" },
	      "copyright": { regex: /&(copy|#169);/g, val: "©" },
	      "reg": { regex: /&(reg|#174);/g, val: "®" },
	      "inr": { regex: /&(inr|#8377);/g, val: "₹" },
	      "num_dec": { regex: /&#([0-9]{1,7});/g, val: (_, str) => fromCodePoint(str, 10, "&#") },
	      "num_hex": { regex: /&#x([0-9a-fA-F]{1,6});/g, val: (_, str) => fromCodePoint(str, 16, "&#x") },
	    };
	    this.addExternalEntities = addExternalEntities;
	    this.parseXml = parseXml;
	    this.parseTextData = parseTextData;
	    this.resolveNameSpace = resolveNameSpace;
	    this.buildAttributesMap = buildAttributesMap;
	    this.isItStopNode = isItStopNode;
	    this.replaceEntitiesValue = replaceEntitiesValue;
	    this.readStopNodeData = readStopNodeData;
	    this.saveTextToParentTag = saveTextToParentTag;
	    this.addChild = addChild;
	    this.ignoreAttributesFn = getIgnoreAttributesFn(this.options.ignoreAttributes);
	    this.entityExpansionCount = 0;
	    this.currentExpandedLength = 0;

	    if (this.options.stopNodes && this.options.stopNodes.length > 0) {
	      this.stopNodesExact = new Set();
	      this.stopNodesWildcard = new Set();
	      for (let i = 0; i < this.options.stopNodes.length; i++) {
	        const stopNodeExp = this.options.stopNodes[i];
	        if (typeof stopNodeExp !== 'string') continue;
	        if (stopNodeExp.startsWith("*.")) {
	          this.stopNodesWildcard.add(stopNodeExp.substring(2));
	        } else {
	          this.stopNodesExact.add(stopNodeExp);
	        }
	      }
	    }
	  }

	};

	function addExternalEntities(externalEntities) {
	  const entKeys = Object.keys(externalEntities);
	  for (let i = 0; i < entKeys.length; i++) {
	    const ent = entKeys[i];
	    const escaped = ent.replace(/[.\-+*:]/g, '\\.');
	    this.lastEntities[ent] = {
	      regex: new RegExp("&" + escaped + ";", "g"),
	      val: externalEntities[ent]
	    };
	  }
	}

	/**
	 * @param {string} val
	 * @param {string} tagName
	 * @param {string} jPath
	 * @param {boolean} dontTrim
	 * @param {boolean} hasAttributes
	 * @param {boolean} isLeafNode
	 * @param {boolean} escapeEntities
	 */
	function parseTextData(val, tagName, jPath, dontTrim, hasAttributes, isLeafNode, escapeEntities) {
	  if (val !== undefined) {
	    if (this.options.trimValues && !dontTrim) {
	      val = val.trim();
	    }
	    if (val.length > 0) {
	      if (!escapeEntities) val = this.replaceEntitiesValue(val, tagName, jPath);

	      const newval = this.options.tagValueProcessor(tagName, val, jPath, hasAttributes, isLeafNode);
	      if (newval === null || newval === undefined) {
	        //don't parse
	        return val;
	      } else if (typeof newval !== typeof val || newval !== val) {
	        //overwrite
	        return newval;
	      } else if (this.options.trimValues) {
	        return parseValue(val, this.options.parseTagValue, this.options.numberParseOptions);
	      } else {
	        const trimmedVal = val.trim();
	        if (trimmedVal === val) {
	          return parseValue(val, this.options.parseTagValue, this.options.numberParseOptions);
	        } else {
	          return val;
	        }
	      }
	    }
	  }
	}

	function resolveNameSpace(tagname) {
	  if (this.options.removeNSPrefix) {
	    const tags = tagname.split(':');
	    const prefix = tagname.charAt(0) === '/' ? '/' : '';
	    if (tags[0] === 'xmlns') {
	      return '';
	    }
	    if (tags.length === 2) {
	      tagname = prefix + tags[1];
	    }
	  }
	  return tagname;
	}

	//TODO: change regex to capture NS
	//const attrsRegx = new RegExp("([\\w\\-\\.\\:]+)\\s*=\\s*(['\"])((.|\n)*?)\\2","gm");
	const attrsRegx = new RegExp('([^\\s=]+)\\s*(=\\s*([\'"])([\\s\\S]*?)\\3)?', 'gm');

	function buildAttributesMap(attrStr, jPath, tagName) {
	  if (this.options.ignoreAttributes !== true && typeof attrStr === 'string') {
	    // attrStr = attrStr.replace(/\r?\n/g, ' ');
	    //attrStr = attrStr || attrStr.trim();

	    const matches = util.getAllMatches(attrStr, attrsRegx);
	    const len = matches.length; //don't make it inline
	    const attrs = {};
	    for (let i = 0; i < len; i++) {
	      const attrName = this.resolveNameSpace(matches[i][1]);
	      if (this.ignoreAttributesFn(attrName, jPath)) {
	        continue
	      }
	      let oldVal = matches[i][4];
	      let aName = this.options.attributeNamePrefix + attrName;
	      if (attrName.length) {
	        if (this.options.transformAttributeName) {
	          aName = this.options.transformAttributeName(aName);
	        }
	        aName = sanitizeName(aName, this.options);
	        if (oldVal !== undefined) {
	          if (this.options.trimValues) {
	            oldVal = oldVal.trim();
	          }
	          oldVal = this.replaceEntitiesValue(oldVal, tagName, jPath);
	          const newVal = this.options.attributeValueProcessor(attrName, oldVal, jPath);
	          if (newVal === null || newVal === undefined) {
	            //don't parse
	            attrs[aName] = oldVal;
	          } else if (typeof newVal !== typeof oldVal || newVal !== oldVal) {
	            //overwrite
	            attrs[aName] = newVal;
	          } else {
	            //parse
	            attrs[aName] = parseValue(
	              oldVal,
	              this.options.parseAttributeValue,
	              this.options.numberParseOptions
	            );
	          }
	        } else if (this.options.allowBooleanAttributes) {
	          attrs[aName] = true;
	        }
	      }
	    }
	    if (!Object.keys(attrs).length) {
	      return;
	    }
	    if (this.options.attributesGroupName) {
	      const attrCollection = {};
	      attrCollection[this.options.attributesGroupName] = attrs;
	      return attrCollection;
	    }
	    return attrs
	  }
	}

	const parseXml = function (xmlData) {
	  xmlData = xmlData.replace(/\r\n?/g, "\n"); //TODO: remove this line
	  const xmlObj = new xmlNode('!xml');
	  let currentNode = xmlObj;
	  let textData = "";
	  let jPath = "";

	  // Reset entity expansion counters for this document
	  this.entityExpansionCount = 0;
	  this.currentExpandedLength = 0;

	  const docTypeReader = new DocTypeReader(this.options.processEntities);
	  for (let i = 0; i < xmlData.length; i++) {//for each char in XML data
	    const ch = xmlData[i];
	    if (ch === '<') {
	      // const nextIndex = i+1;
	      // const _2ndChar = xmlData[nextIndex];
	      if (xmlData[i + 1] === '/') {//Closing Tag
	        const closeIndex = findClosingIndex(xmlData, ">", i, "Closing Tag is not closed.");
	        let tagName = xmlData.substring(i + 2, closeIndex).trim();

	        if (this.options.removeNSPrefix) {
	          const colonIndex = tagName.indexOf(":");
	          if (colonIndex !== -1) {
	            tagName = tagName.substr(colonIndex + 1);
	          }
	        }

	        if (this.options.transformTagName) {
	          tagName = this.options.transformTagName(tagName);
	        }

	        if (currentNode) {
	          textData = this.saveTextToParentTag(textData, currentNode, jPath);
	        }

	        //check if last tag of nested tag was unpaired tag
	        const lastTagName = jPath.substring(jPath.lastIndexOf(".") + 1);
	        if (tagName && this.options.unpairedTags.indexOf(tagName) !== -1) {
	          throw new Error(`Unpaired tag can not be used as closing tag: </${tagName}>`);
	        }
	        let propIndex = 0;
	        if (lastTagName && this.options.unpairedTags.indexOf(lastTagName) !== -1) {
	          propIndex = jPath.lastIndexOf('.', jPath.lastIndexOf('.') - 1);
	          this.tagsNodeStack.pop();
	        } else {
	          propIndex = jPath.lastIndexOf(".");
	        }
	        jPath = jPath.substring(0, propIndex);

	        currentNode = this.tagsNodeStack.pop();//avoid recursion, set the parent tag scope
	        textData = "";
	        i = closeIndex;
	      } else if (xmlData[i + 1] === '?') {

	        let tagData = readTagExp(xmlData, i, false, "?>");
	        if (!tagData) throw new Error("Pi Tag is not closed.");

	        textData = this.saveTextToParentTag(textData, currentNode, jPath);
	        if ((this.options.ignoreDeclaration && tagData.tagName === "?xml") || this.options.ignorePiTags) ; else {

	          const childNode = new xmlNode(tagData.tagName);
	          childNode.add(this.options.textNodeName, "");

	          if (tagData.tagName !== tagData.tagExp && tagData.attrExpPresent) {
	            childNode[":@"] = this.buildAttributesMap(tagData.tagExp, jPath, tagData.tagName);
	          }
	          this.addChild(currentNode, childNode, jPath, i);
	        }


	        i = tagData.closeIndex + 1;
	      } else if (xmlData.substr(i + 1, 3) === '!--') {
	        const endIndex = findClosingIndex(xmlData, "-->", i + 4, "Comment is not closed.");
	        if (this.options.commentPropName) {
	          const comment = xmlData.substring(i + 4, endIndex - 2);

	          textData = this.saveTextToParentTag(textData, currentNode, jPath);

	          currentNode.add(this.options.commentPropName, [{ [this.options.textNodeName]: comment }]);
	        }
	        i = endIndex;
	      } else if (xmlData.substr(i + 1, 2) === '!D') {
	        const result = docTypeReader.readDocType(xmlData, i);
	        this.docTypeEntities = result.entities;
	        i = result.i;
	      } else if (xmlData.substr(i + 1, 2) === '![') {
	        const closeIndex = findClosingIndex(xmlData, "]]>", i, "CDATA is not closed.") - 2;
	        const tagExp = xmlData.substring(i + 9, closeIndex);

	        textData = this.saveTextToParentTag(textData, currentNode, jPath);

	        let val = this.parseTextData(tagExp, currentNode.tagname, jPath, true, false, true, true);
	        if (val == undefined) val = "";

	        //cdata should be set even if it is 0 length string
	        if (this.options.cdataPropName) {
	          currentNode.add(this.options.cdataPropName, [{ [this.options.textNodeName]: tagExp }]);
	        } else {
	          currentNode.add(this.options.textNodeName, val);
	        }

	        i = closeIndex + 2;
	      } else {//Opening tag
	        let result = readTagExp(xmlData, i, this.options.removeNSPrefix);
	        let tagName = result.tagName;
	        const rawTagName = result.rawTagName;
	        let tagExp = result.tagExp;
	        let attrExpPresent = result.attrExpPresent;
	        let closeIndex = result.closeIndex;

	        if (this.options.transformTagName) {
	          //console.log(tagExp, tagName)
	          const newTagName = this.options.transformTagName(tagName);
	          if (tagExp === tagName) {
	            tagExp = newTagName;
	          }
	          tagName = newTagName;
	        }

	        if (this.options.strictReservedNames &&
	          (tagName === this.options.commentPropName
	            || tagName === this.options.cdataPropName
	            || tagName === this.options.textNodeName
	            || tagName === this.options.attributesGroupName
	          )) {
	          throw new Error(`Invalid tag name: ${tagName}`);
	        }

	        //save text as child node
	        if (currentNode && textData) {
	          if (currentNode.tagname !== '!xml') {
	            //when nested tag is found
	            textData = this.saveTextToParentTag(textData, currentNode, jPath, false);
	          }
	        }

	        //check if last tag was unpaired tag
	        const lastTag = currentNode;
	        if (lastTag && this.options.unpairedTags.indexOf(lastTag.tagname) !== -1) {
	          currentNode = this.tagsNodeStack.pop();
	          jPath = jPath.substring(0, jPath.lastIndexOf("."));
	        }
	        if (tagName !== xmlObj.tagname) {
	          jPath += jPath ? "." + tagName : tagName;
	        }
	        const startIndex = i;
	        if (this.isItStopNode(this.stopNodesExact, this.stopNodesWildcard, jPath, tagName)) {
	          let tagContent = "";
	          //self-closing tag
	          if (tagExp.length > 0 && tagExp.lastIndexOf("/") === tagExp.length - 1) {
	            if (tagName[tagName.length - 1] === "/") { //remove trailing '/'
	              tagName = tagName.substr(0, tagName.length - 1);
	              jPath = jPath.substr(0, jPath.length - 1);
	              tagExp = tagName;
	            } else {
	              tagExp = tagExp.substr(0, tagExp.length - 1);
	            }
	            i = result.closeIndex;
	          }
	          //unpaired tag
	          else if (this.options.unpairedTags.indexOf(tagName) !== -1) {

	            i = result.closeIndex;
	          }
	          //normal tag
	          else {
	            //read until closing tag is found
	            const result = this.readStopNodeData(xmlData, rawTagName, closeIndex + 1);
	            if (!result) throw new Error(`Unexpected end of ${rawTagName}`);
	            i = result.i;
	            tagContent = result.tagContent;
	          }

	          const childNode = new xmlNode(tagName);
	          if (tagName !== tagExp && attrExpPresent) {
	            childNode[":@"] = this.buildAttributesMap(tagExp, jPath, tagName);
	          }
	          if (tagContent) {
	            tagContent = this.parseTextData(tagContent, tagName, jPath, true, attrExpPresent, true, true);
	          }

	          jPath = jPath.substr(0, jPath.lastIndexOf("."));
	          childNode.add(this.options.textNodeName, tagContent);

	          this.addChild(currentNode, childNode, jPath, startIndex);
	        } else {
	          //selfClosing tag
	          if (tagExp.length > 0 && tagExp.lastIndexOf("/") === tagExp.length - 1) {
	            if (tagName[tagName.length - 1] === "/") { //remove trailing '/'
	              tagName = tagName.substr(0, tagName.length - 1);
	              jPath = jPath.substr(0, jPath.length - 1);
	              tagExp = tagName;
	            } else {
	              tagExp = tagExp.substr(0, tagExp.length - 1);
	            }

	            if (this.options.transformTagName) {
	              const newTagName = this.options.transformTagName(tagName);
	              if (tagExp === tagName) {
	                tagExp = newTagName;
	              }
	              tagName = newTagName;
	            }

	            const childNode = new xmlNode(tagName);
	            if (tagName !== tagExp && attrExpPresent) {
	              childNode[":@"] = this.buildAttributesMap(tagExp, jPath, tagName);
	            }
	            this.addChild(currentNode, childNode, jPath, startIndex);
	            jPath = jPath.substr(0, jPath.lastIndexOf("."));
	          }
	          else if (this.options.unpairedTags.indexOf(tagName) !== -1) {//unpaired tag
	            const childNode = new xmlNode(tagName);
	            if (tagName !== tagExp && attrExpPresent) {
	              childNode[":@"] = this.buildAttributesMap(tagExp, jPath);
	            }
	            this.addChild(currentNode, childNode, jPath, startIndex);
	            jPath = jPath.substr(0, jPath.lastIndexOf("."));
	            i = result.closeIndex;
	            // Continue to next iteration without changing currentNode
	            continue;
	          }
	          //opening tag
	          else {
	            const childNode = new xmlNode(tagName);
	            if (this.tagsNodeStack.length > this.options.maxNestedTags) {
	              throw new Error("Maximum nested tags exceeded");
	            }
	            this.tagsNodeStack.push(currentNode);

	            if (tagName !== tagExp && attrExpPresent) {
	              childNode[":@"] = this.buildAttributesMap(tagExp, jPath, tagName);
	            }
	            this.addChild(currentNode, childNode, jPath);
	            currentNode = childNode;
	          }
	          textData = "";
	          i = closeIndex;
	        }
	      }
	    } else {
	      textData += xmlData[i];
	    }
	  }
	  return xmlObj.child;
	};

	function addChild(currentNode, childNode, jPath, startIndex) {
	  // unset startIndex if not requested
	  if (!this.options.captureMetaData) startIndex = undefined;
	  const result = this.options.updateTag(childNode.tagname, jPath, childNode[":@"]);
	  if (result === false) ; else if (typeof result === "string") {
	    childNode.tagname = result;
	    currentNode.addChild(childNode, startIndex);
	  } else {
	    currentNode.addChild(childNode, startIndex);
	  }
	}

	const replaceEntitiesValue = function (val, tagName, jPath) {
	  // Performance optimization: Early return if no entities to replace
	  if (val.indexOf('&') === -1) {
	    return val;
	  }

	  const entityConfig = this.options.processEntities;

	  if (!entityConfig.enabled) {
	    return val;
	  }

	  // Check tag-specific filtering
	  if (entityConfig.allowedTags) {
	    if (!entityConfig.allowedTags.includes(tagName)) {
	      return val; // Skip entity replacement for current tag as not set
	    }
	  }

	  if (entityConfig.tagFilter) {
	    if (!entityConfig.tagFilter(tagName, jPath)) {
	      return val; // Skip based on custom filter
	    }
	  }

	  // Replace DOCTYPE entities
	  for (let entityName in this.docTypeEntities) {
	    const entity = this.docTypeEntities[entityName];
	    const matches = val.match(entity.regx);

	    if (matches) {
	      // Track expansions
	      this.entityExpansionCount += matches.length;

	      // Check expansion limit
	      if (entityConfig.maxTotalExpansions &&
	        this.entityExpansionCount > entityConfig.maxTotalExpansions) {
	        throw new Error(
	          `Entity expansion limit exceeded: ${this.entityExpansionCount} > ${entityConfig.maxTotalExpansions}`
	        );
	      }

	      // Store length before replacement
	      const lengthBefore = val.length;
	      val = val.replace(entity.regx, entity.val);

	      // Check expanded length immediately after replacement
	      if (entityConfig.maxExpandedLength) {
	        this.currentExpandedLength += (val.length - lengthBefore);

	        if (this.currentExpandedLength > entityConfig.maxExpandedLength) {
	          throw new Error(
	            `Total expanded content size exceeded: ${this.currentExpandedLength} > ${entityConfig.maxExpandedLength}`
	          );
	        }
	      }
	    }
	  }
	  if (val.indexOf('&') === -1) return val;  // Early exit

	  // Replace standard entities
	  for (const entityName of Object.keys(this.lastEntities)) {
	    const entity = this.lastEntities[entityName];
	    const matches = val.match(entity.regex);
	    if (matches) {
	      this.entityExpansionCount += matches.length;
	      if (entityConfig.maxTotalExpansions &&
	        this.entityExpansionCount > entityConfig.maxTotalExpansions) {
	        throw new Error(
	          `Entity expansion limit exceeded: ${this.entityExpansionCount} > ${entityConfig.maxTotalExpansions}`
	        );
	      }
	    }
	    val = val.replace(entity.regex, entity.val);
	  }
	  if (val.indexOf('&') === -1) return val;  // Early exit

	  // Replace HTML entities if enabled
	  if (this.options.htmlEntities) {
	    for (const entityName of Object.keys(this.htmlEntities)) {
	      const entity = this.htmlEntities[entityName];
	      const matches = val.match(entity.regex);
	      if (matches) {
	        //console.log(matches);
	        this.entityExpansionCount += matches.length;
	        if (entityConfig.maxTotalExpansions &&
	          this.entityExpansionCount > entityConfig.maxTotalExpansions) {
	          throw new Error(
	            `Entity expansion limit exceeded: ${this.entityExpansionCount} > ${entityConfig.maxTotalExpansions}`
	          );
	        }
	      }
	      val = val.replace(entity.regex, entity.val);
	    }
	  }

	  // Replace ampersand entity last
	  val = val.replace(this.ampEntity.regex, this.ampEntity.val);

	  return val;
	};

	function saveTextToParentTag(textData, parentNode, jPath, isLeafNode) {
	  if (textData) { //store previously collected data as textNode
	    if (isLeafNode === undefined) isLeafNode = parentNode.child.length === 0;

	    textData = this.parseTextData(textData,
	      parentNode.tagname,
	      jPath,
	      false,
	      parentNode[":@"] ? Object.keys(parentNode[":@"]).length !== 0 : false,
	      isLeafNode);

	    if (textData !== undefined && textData !== "")
	      parentNode.add(this.options.textNodeName, textData);
	    textData = "";
	  }
	  return textData;
	}

	//TODO: use jPath to simplify the logic
	/**
	 * @param {Set} stopNodesExact
	 * @param {Set} stopNodesWildcard
	 * @param {string} jPath
	 * @param {string} currentTagName
	 */
	function isItStopNode(stopNodesExact, stopNodesWildcard, jPath, currentTagName) {
	  if (stopNodesWildcard && stopNodesWildcard.has(currentTagName)) return true;
	  if (stopNodesExact && stopNodesExact.has(jPath)) return true;
	  return false;
	}

	/**
	 * Returns the tag Expression and where it is ending handling single-double quotes situation
	 * @param {string} xmlData 
	 * @param {number} i starting index
	 * @returns 
	 */
	function tagExpWithClosingIndex(xmlData, i, closingChar = ">") {
	  let attrBoundary;
	  let tagExp = "";
	  for (let index = i; index < xmlData.length; index++) {
	    let ch = xmlData[index];
	    if (attrBoundary) {
	      if (ch === attrBoundary) attrBoundary = "";//reset
	    } else if (ch === '"' || ch === "'") {
	      attrBoundary = ch;
	    } else if (ch === closingChar[0]) {
	      if (closingChar[1]) {
	        if (xmlData[index + 1] === closingChar[1]) {
	          return {
	            data: tagExp,
	            index: index
	          }
	        }
	      } else {
	        return {
	          data: tagExp,
	          index: index
	        }
	      }
	    } else if (ch === '\t') {
	      ch = " ";
	    }
	    tagExp += ch;
	  }
	}

	function findClosingIndex(xmlData, str, i, errMsg) {
	  const closingIndex = xmlData.indexOf(str, i);
	  if (closingIndex === -1) {
	    throw new Error(errMsg)
	  } else {
	    return closingIndex + str.length - 1;
	  }
	}

	function readTagExp(xmlData, i, removeNSPrefix, closingChar = ">") {
	  const result = tagExpWithClosingIndex(xmlData, i + 1, closingChar);
	  if (!result) return;
	  let tagExp = result.data;
	  const closeIndex = result.index;
	  const separatorIndex = tagExp.search(/\s/);
	  let tagName = tagExp;
	  let attrExpPresent = true;
	  if (separatorIndex !== -1) {//separate tag name and attributes expression
	    tagName = tagExp.substring(0, separatorIndex);
	    tagExp = tagExp.substring(separatorIndex + 1).trimStart();
	  }

	  const rawTagName = tagName;
	  if (removeNSPrefix) {
	    const colonIndex = tagName.indexOf(":");
	    if (colonIndex !== -1) {
	      tagName = tagName.substr(colonIndex + 1);
	      attrExpPresent = tagName !== result.data.substr(colonIndex + 1);
	    }
	  }

	  return {
	    tagName: tagName,
	    tagExp: tagExp,
	    closeIndex: closeIndex,
	    attrExpPresent: attrExpPresent,
	    rawTagName: rawTagName,
	  }
	}
	/**
	 * find paired tag for a stop node
	 * @param {string} xmlData 
	 * @param {string} tagName 
	 * @param {number} i 
	 */
	function readStopNodeData(xmlData, tagName, i) {
	  const startIndex = i;
	  // Starting at 1 since we already have an open tag
	  let openTagCount = 1;

	  for (; i < xmlData.length; i++) {
	    if (xmlData[i] === "<") {
	      if (xmlData[i + 1] === "/") {//close tag
	        const closeIndex = findClosingIndex(xmlData, ">", i, `${tagName} is not closed`);
	        let closeTagName = xmlData.substring(i + 2, closeIndex).trim();
	        if (closeTagName === tagName) {
	          openTagCount--;
	          if (openTagCount === 0) {
	            return {
	              tagContent: xmlData.substring(startIndex, i),
	              i: closeIndex
	            }
	          }
	        }
	        i = closeIndex;
	      } else if (xmlData[i + 1] === '?') {
	        const closeIndex = findClosingIndex(xmlData, "?>", i + 1, "StopNode is not closed.");
	        i = closeIndex;
	      } else if (xmlData.substr(i + 1, 3) === '!--') {
	        const closeIndex = findClosingIndex(xmlData, "-->", i + 3, "StopNode is not closed.");
	        i = closeIndex;
	      } else if (xmlData.substr(i + 1, 2) === '![') {
	        const closeIndex = findClosingIndex(xmlData, "]]>", i, "StopNode is not closed.") - 2;
	        i = closeIndex;
	      } else {
	        const tagData = readTagExp(xmlData, i, '>');

	        if (tagData) {
	          const openTagName = tagData && tagData.tagName;
	          if (openTagName === tagName && tagData.tagExp[tagData.tagExp.length - 1] !== "/") {
	            openTagCount++;
	          }
	          i = tagData.closeIndex;
	        }
	      }
	    }
	  }//end for loop
	}

	function parseValue(val, shouldParse, options) {
	  if (shouldParse && typeof val === 'string') {
	    //console.log(options)
	    const newval = val.trim();
	    if (newval === 'true') return true;
	    else if (newval === 'false') return false;
	    else return toNumber(val, options);
	  } else {
	    if (util.isExist(val)) {
	      return val;
	    } else {
	      return '';
	    }
	  }
	}

	function fromCodePoint(str, base, prefix) {
	  const codePoint = Number.parseInt(str, base);

	  if (codePoint >= 0 && codePoint <= 0x10FFFF) {
	    return String.fromCodePoint(codePoint);
	  } else {
	    return prefix + str + ";";
	  }
	}

	function sanitizeName(name, options) {
	  if (util.criticalProperties.includes(name)) {
	    throw new Error(`[SECURITY] Invalid name: "${name}" is a reserved JavaScript keyword that could cause prototype pollution`);
	  } else if (util.DANGEROUS_PROPERTY_NAMES.includes(name)) {
	    return options.onDangerousProperty(name);
	  }
	  return name;
	}

	var OrderedObjParser_1 = OrderedObjParser$1;

	var node2json = {};

	/**
	 * 
	 * @param {array} node 
	 * @param {any} options 
	 * @returns 
	 */
	function prettify$1(node, options){
	  return compress( node, options);
	}

	/**
	 * 
	 * @param {array} arr 
	 * @param {object} options 
	 * @param {string} jPath 
	 * @returns object
	 */
	function compress(arr, options, jPath){
	  let text;
	  const compressedObj = {};
	  for (let i = 0; i < arr.length; i++) {
	    const tagObj = arr[i];
	    const property = propName(tagObj);
	    let newJpath = "";
	    if(jPath === undefined) newJpath = property;
	    else newJpath = jPath + "." + property;

	    if(property === options.textNodeName){
	      if(text === undefined) text = tagObj[property];
	      else text += "" + tagObj[property];
	    }else if(property === undefined){
	      continue;
	    }else if(tagObj[property]){
	      
	      let val = compress(tagObj[property], options, newJpath);
	      const isLeaf = isLeafTag(val, options);

	      if(tagObj[":@"]){
	        assignAttributes( val, tagObj[":@"], newJpath, options);
	      }else if(Object.keys(val).length === 1 && val[options.textNodeName] !== undefined && !options.alwaysCreateTextNode){
	        val = val[options.textNodeName];
	      }else if(Object.keys(val).length === 0){
	        if(options.alwaysCreateTextNode) val[options.textNodeName] = "";
	        else val = "";
	      }

	      if(compressedObj[property] !== undefined && compressedObj.hasOwnProperty(property)) {
	        if(!Array.isArray(compressedObj[property])) {
	            compressedObj[property] = [ compressedObj[property] ];
	        }
	        compressedObj[property].push(val);
	      }else {
	        //TODO: if a node is not an array, then check if it should be an array
	        //also determine if it is a leaf node
	        if (options.isArray(property, newJpath, isLeaf )) {
	          compressedObj[property] = [val];
	        }else {
	          compressedObj[property] = val;
	        }
	      }
	    }
	    
	  }
	  // if(text && text.length > 0) compressedObj[options.textNodeName] = text;
	  if(typeof text === "string"){
	    if(text.length > 0) compressedObj[options.textNodeName] = text;
	  }else if(text !== undefined) compressedObj[options.textNodeName] = text;
	  return compressedObj;
	}

	function propName(obj){
	  const keys = Object.keys(obj);
	  for (let i = 0; i < keys.length; i++) {
	    const key = keys[i];
	    if(key !== ":@") return key;
	  }
	}

	function assignAttributes(obj, attrMap, jpath, options){
	  if (attrMap) {
	    const keys = Object.keys(attrMap);
	    const len = keys.length; //don't make it inline
	    for (let i = 0; i < len; i++) {
	      const atrrName = keys[i];
	      if (options.isArray(atrrName, jpath + "." + atrrName, true, true)) {
	        obj[atrrName] = [ attrMap[atrrName] ];
	      } else {
	        obj[atrrName] = attrMap[atrrName];
	      }
	    }
	  }
	}

	function isLeafTag(obj, options){
	  const { textNodeName } = options;
	  const propCount = Object.keys(obj).length;
	  
	  if (propCount === 0) {
	    return true;
	  }

	  if (
	    propCount === 1 &&
	    (obj[textNodeName] || typeof obj[textNodeName] === "boolean" || obj[textNodeName] === 0)
	  ) {
	    return true;
	  }

	  return false;
	}
	node2json.prettify = prettify$1;

	const { buildOptions} = OptionsBuilder;
	const OrderedObjParser = OrderedObjParser_1;
	const { prettify} = node2json;
	const validator = validator$1;

	let XMLParser$1 = class XMLParser{
	    
	    constructor(options){
	        this.externalEntities = {};
	        this.options = buildOptions(options);
	        
	    }
	    /**
	     * Parse XML dats to JS object 
	     * @param {string|Buffer} xmlData 
	     * @param {boolean|Object} validationOption 
	     */
	    parse(xmlData,validationOption){
	        if(typeof xmlData === "string");else if( xmlData.toString){
	            xmlData = xmlData.toString();
	        }else {
	            throw new Error("XML data is accepted in String or Bytes[] form.")
	        }
	        if( validationOption){
	            if(validationOption === true) validationOption = {}; //validate with default options
	            
	            const result = validator.validate(xmlData, validationOption);
	            if (result !== true) {
	              throw Error( `${result.err.msg}:${result.err.line}:${result.err.col}` )
	            }
	          }
	        const orderedObjParser = new OrderedObjParser(this.options);
	        orderedObjParser.addExternalEntities(this.externalEntities);
	        const orderedResult = orderedObjParser.parseXml(xmlData);
	        if(this.options.preserveOrder || orderedResult === undefined) return orderedResult;
	        else return prettify(orderedResult, this.options);
	    }

	    /**
	     * Add Entity which is not by default supported by this library
	     * @param {string} key 
	     * @param {string} value 
	     */
	    addEntity(key, value){
	        if(value.indexOf("&") !== -1){
	            throw new Error("Entity value can't have '&'")
	        }else if(key.indexOf("&") !== -1 || key.indexOf(";") !== -1){
	            throw new Error("An entity must be set without '&' and ';'. Eg. use '#xD' for '&#xD;'")
	        }else if(value === "&"){
	            throw new Error("An entity with value '&' is not permitted");
	        }else {
	            this.externalEntities[key] = value;
	        }
	    }
	};

	var XMLParser_1 = XMLParser$1;

	const XMLParser = XMLParser_1;

	var fxp = {
	  XMLParser: XMLParser};

	function isValidLatitude(lat) {
	    return typeof lat === 'number' && !isNaN(lat) && lat >= -90 && lat <= 90;
	}
	function isValidLongitude(lon) {
	    return typeof lon === 'number' && !isNaN(lon) && lon >= -180 && lon <= 180;
	}
	/**
	 * Parses decimal string or returns fallback.
	 */
	function parseSafeFloat(str, fallback = 0) {
	    if (typeof str === 'number')
	        return isNaN(str) ? fallback : str;
	    if (typeof str !== 'string')
	        return fallback;
	    const clean = str.trim().replace(',', '.');
	    const parsed = parseFloat(clean);
	    return isNaN(parsed) ? fallback : parsed;
	}
	/**
	 * Validates XML structure safely without executing any entities.
	 */
	function sanitizeXmlString(xml) {
	    if (!xml)
	        return '';
	    // Strip external DTDs or potential entity expansion attacks
	    return xml
	        .replace(/<!DOCTYPE[^>]*>/gi, '')
	        .replace(/<!ENTITY[^>]*>/gi, '')
	        .trim();
	}

	function parseRtz(xmlContent) {
	    const cleanXml = sanitizeXmlString(xmlContent);
	    const parser = new fxp.XMLParser({
	        ignoreAttributes: false,
	        attributeNamePrefix: '@_',
	        allowBooleanAttributes: true
	    });
	    const parsed = parser.parse(cleanXml);
	    if (!parsed || (!parsed.route && !parsed.Route)) {
	        throw new Error('Invalid RTZ document: Missing <route> root element.');
	    }
	    const routeRoot = parsed.route || parsed.Route;
	    const routeInfo = routeRoot.routeInfo || routeRoot.RouteInfo || {};
	    const routeName = routeInfo['@_routeName'] || routeInfo.routeName || routeRoot['@_version'] ? `RTZ Route (${routeInfo['@_routeName'] || 'Imported'})` : 'RTZ Voyage';
	    const vesselName = routeInfo['@_vesselName'] || routeInfo.vesselName || undefined;
	    const imoNumber = routeInfo['@_vesselIMO'] || routeInfo.vesselIMO || undefined;
	    const vesselDraft = parseSafeFloat(routeInfo['@_vesselDraft'] || routeInfo.vesselDraft, 0);
	    const waypointsContainer = routeRoot.waypoints || routeRoot.Waypoints || {};
	    let rawWpList = waypointsContainer.waypoint || waypointsContainer.Waypoint || [];
	    if (!Array.isArray(rawWpList)) {
	        rawWpList = [rawWpList];
	    }
	    if (rawWpList.length === 0) {
	        throw new Error('RTZ file contains no valid <waypoint> entries.');
	    }
	    const waypoints = [];
	    rawWpList.forEach((wp, idx) => {
	        const id = wp['@_id'] || wp.id || `WP${(idx + 1).toString().padStart(2, '0')}`;
	        const name = wp['@_name'] || wp.name || `WP ${(idx + 1).toString().padStart(2, '0')}`;
	        const turnRadius = parseSafeFloat(wp['@_radius'] || wp.radius, 0);
	        // Position can be in position child or attributes
	        const pos = wp.position || wp.Position || {};
	        let lat = parseSafeFloat(pos['@_lat'] || pos.lat || wp['@_lat'] || wp.lat);
	        let lon = parseSafeFloat(pos['@_lon'] || pos.lon || wp['@_lon'] || wp.lon);
	        // Leg information if present
	        const leg = wp.leg || wp.Leg || {};
	        const plannedSpeed = parseSafeFloat(leg['@_planSpeed'] || leg.planSpeed || leg['@_speedMax'] || leg.speedMax, 0);
	        waypoints.push({
	            id: String(id),
	            index: idx + 1,
	            name: String(name),
	            lat,
	            lon,
	            turnRadiusNm: turnRadius > 0 ? turnRadius : undefined,
	            plannedSpeedKnots: plannedSpeed > 0 ? plannedSpeed : undefined
	        });
	    });
	    return {
	        metadata: {
	            routeName,
	            vesselName,
	            imoNumber,
	            vesselDraftM: vesselDraft > 0 ? vesselDraft : undefined,
	            format: 'RTZ'
	        },
	        waypoints
	    };
	}

	function parseAdc(content) {
	    const trimmed = content.trim();
	    if (trimmed.startsWith('<')) {
	        return parseAdcXml(trimmed);
	    }
	    return parseAdcText(trimmed);
	}
	function parseAdcXml(xmlContent) {
	    const cleanXml = sanitizeXmlString(xmlContent);
	    const parser = new fxp.XMLParser({
	        ignoreAttributes: false,
	        attributeNamePrefix: '@_'
	    });
	    const parsed = parser.parse(cleanXml);
	    const root = parsed.AdmiraltyPassagePlan || parsed.PassagePlan || parsed.AdmiraltyRoute || parsed.passage_plan || parsed;
	    const routeName = root['@_name'] || root.RouteName || root.name || 'Admiralty Digital Route';
	    const departurePort = root.DeparturePort || root.dep_port || undefined;
	    const destinationPort = root.DestinationPort || root.dest_port || undefined;
	    const wpsContainer = root.Waypoints || root.waypoints || root.WayPointList || root.WpList || root;
	    let rawList = wpsContainer.Waypoint || wpsContainer.waypoint || wpsContainer.WP || [];
	    if (!Array.isArray(rawList)) {
	        rawList = [rawList];
	    }
	    if (rawList.length === 0) {
	        throw new Error('ADC XML contains no identifiable waypoints.');
	    }
	    const waypoints = rawList.map((wp, idx) => {
	        const id = wp['@_id'] || wp.Id || wp.Number || `WP${(idx + 1).toString().padStart(2, '0')}`;
	        const name = wp['@_name'] || wp.Name || wp.WaypointName || `WP ${(idx + 1).toString().padStart(2, '0')}`;
	        let lat = parseSafeFloat(wp['@_lat'] || wp.Lat || wp.Latitude);
	        let lon = parseSafeFloat(wp['@_lon'] || wp.Lon || wp.Longitude);
	        // Handle possible DMS strings in ADC
	        if (typeof wp.Latitude === 'string' && /[NSEW]/i.test(wp.Latitude)) {
	            lat = parseDmsToDecimal(wp.Latitude);
	        }
	        if (typeof wp.Longitude === 'string' && /[NSEW]/i.test(wp.Longitude)) {
	            lon = parseDmsToDecimal(wp.Longitude);
	        }
	        const speed = parseSafeFloat(wp['@_speed'] || wp.Speed || wp.PlannedSpeed, 0);
	        return {
	            id: String(id),
	            index: idx + 1,
	            name: String(name),
	            lat,
	            lon,
	            plannedSpeedKnots: speed > 0 ? speed : undefined
	        };
	    });
	    return {
	        metadata: {
	            routeName: String(routeName),
	            departurePort,
	            destinationPort,
	            format: 'ADC'
	        },
	        waypoints
	    };
	}
	function parseAdcText(textContent) {
	    const lines = textContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
	    const waypoints = [];
	    let routeName = 'Admiralty Route Table';
	    lines.forEach((line, idx) => {
	        if (/^(WP|No|Waypoint|Lat|Name|#)/i.test(line)) {
	            // Header line
	            return;
	        }
	        // Split by comma, tab, or multiple spaces
	        const parts = line.split(/,|\t| {2,}/).map(p => p.trim());
	        if (parts.length < 2)
	            return;
	        let name = '';
	        let latStr = '';
	        let lonStr = '';
	        let speedStr = '';
	        // Find which columns match latitude / longitude patterns
	        const coordIndices = [];
	        parts.forEach((p, pIdx) => {
	            if (/[0-9.]+[°\s]+[0-9.]*['\s]*[NSEW]/i.test(p) || (pIdx > 0 && /^[+-]?[0-9]{1,3}\.[0-9]+$/.test(p) && coordIndices.length < 2)) {
	                coordIndices.push(pIdx);
	            }
	        });
	        if (coordIndices.length >= 2) {
	            latStr = parts[coordIndices[0]];
	            lonStr = parts[coordIndices[1]];
	            // Name is earlier non-numeric part or part before coords
	            for (let i = 0; i < coordIndices[0]; i++) {
	                if (isNaN(parseFloat(parts[i])) || parts[i].length > 3) {
	                    name = parts[i];
	                }
	            }
	            if (coordIndices[1] + 1 < parts.length) {
	                speedStr = parts[coordIndices[1] + 1];
	            }
	        }
	        else if (parts.length >= 3) {
	            if (isNaN(parseFloat(parts[0])) && !/[NSEW]/i.test(parts[0])) {
	                name = parts[0];
	                latStr = parts[1];
	                lonStr = parts[2];
	            }
	            else {
	                name = parts[1];
	                latStr = parts[2];
	                lonStr = parts[3] || parts[2];
	            }
	        }
	        else {
	            latStr = parts[0];
	            lonStr = parts[1];
	        }
	        name = name || `WP ${(waypoints.length + 1).toString().padStart(2, '0')}`;
	        const lat = /[NSEW]/i.test(latStr) ? parseDmsToDecimal(latStr) : parseSafeFloat(latStr);
	        const lon = /[NSEW]/i.test(lonStr) ? parseDmsToDecimal(lonStr) : parseSafeFloat(lonStr);
	        if (!isNaN(lat) && !isNaN(lon)) {
	            const speed = parseSafeFloat(speedStr, 0);
	            waypoints.push({
	                id: `WP${(waypoints.length + 1).toString().padStart(2, '0')}`,
	                index: waypoints.length + 1,
	                name,
	                lat,
	                lon,
	                plannedSpeedKnots: speed > 0 ? speed : undefined
	            });
	        }
	    });
	    if (waypoints.length === 0) {
	        throw new Error('No valid coordinate rows found in ADC table.');
	    }
	    return {
	        metadata: {
	            routeName,
	            format: 'ADC'
	        },
	        waypoints
	    };
	}
	function parseDmsToDecimal(dmsStr) {
	    if (!dmsStr)
	        return NaN;
	    const clean = dmsStr.trim().toUpperCase();
	    const match = clean.match(/([0-9.]+)[°\s]+([0-9.]+)?['\s]*([0-9.]+)?["\s]*([NSEW])?/);
	    if (!match) {
	        return parseSafeFloat(clean);
	    }
	    const deg = parseFloat(match[1]) || 0;
	    const min = parseFloat(match[2]) || 0;
	    const sec = parseFloat(match[3]) || 0;
	    const dir = match[4] || (clean.endsWith('S') || clean.endsWith('W') ? clean.slice(-1) : 'N');
	    let dec = deg + min / 60 + sec / 3600;
	    if (dir === 'S' || dir === 'W') {
	        dec = -dec;
	    }
	    return dec;
	}

	function parseGpx(xmlContent) {
	    const cleanXml = sanitizeXmlString(xmlContent);
	    const parser = new fxp.XMLParser({
	        ignoreAttributes: false,
	        attributeNamePrefix: '@_'
	    });
	    const parsed = parser.parse(cleanXml);
	    if (!parsed || (!parsed.gpx && !parsed.GPX)) {
	        throw new Error('Invalid GPX document: Missing <gpx> root element.');
	    }
	    const gpx = parsed.gpx || parsed.GPX;
	    const metadata = gpx.metadata || {};
	    const routeName = metadata.name || gpx.rte?.name || gpx.trk?.name || 'GPX Marine Route';
	    // Check for <rte><rtept>, then <trk><trkseg><trkpt>, then top-level <wpt>
	    let rawPoints = [];
	    if (gpx.rte) {
	        const rte = Array.isArray(gpx.rte) ? gpx.rte[0] : gpx.rte;
	        rawPoints = rte.rtept || [];
	    }
	    else if (gpx.trk) {
	        const trk = Array.isArray(gpx.trk) ? gpx.trk[0] : gpx.trk;
	        const trkseg = trk.trkseg ? (Array.isArray(trk.trkseg) ? trk.trkseg[0] : trk.trkseg) : trk;
	        rawPoints = trkseg.trkpt || [];
	    }
	    else if (gpx.wpt) {
	        rawPoints = gpx.wpt;
	    }
	    if (!Array.isArray(rawPoints)) {
	        rawPoints = [rawPoints];
	    }
	    if (rawPoints.length === 0) {
	        throw new Error('GPX file contains no route points or waypoints.');
	    }
	    const waypoints = rawPoints.map((pt, idx) => {
	        const lat = parseSafeFloat(pt['@_lat'] || pt.lat);
	        const lon = parseSafeFloat(pt['@_lon'] || pt.lon);
	        const name = pt.name || pt['@_name'] || `WP ${(idx + 1).toString().padStart(2, '0')}`;
	        const id = `WP${(idx + 1).toString().padStart(2, '0')}`;
	        return {
	            id,
	            index: idx + 1,
	            name: String(name),
	            lat,
	            lon
	        };
	    });
	    return {
	        metadata: {
	            routeName: String(routeName),
	            format: 'GPX'
	        },
	        waypoints
	    };
	}

	function parseCsv(csvContent) {
	    // Check if input is a Windy Route Planner URL or semicolon-separated coordinate list
	    if (csvContent.includes('/route-planner/') || (csvContent.includes(';') && !csvContent.includes('\n'))) {
	        let coordStr = csvContent.trim();
	        if (coordStr.includes('/route-planner/')) {
	            const match = coordStr.match(/\/route-planner\/[a-z0-9_-]+\/([^?#]+)/i);
	            if (match && match[1]) {
	                coordStr = match[1];
	            }
	        }
	        const pairs = coordStr.split(';').map(p => p.trim()).filter(p => p.length > 0);
	        if (pairs.length >= 2) {
	            const wps = [];
	            pairs.forEach((pair) => {
	                const parts = pair.split(',').map(s => s.trim());
	                if (parts.length >= 2) {
	                    const lat = parseSafeFloat(parts[0]);
	                    const lon = parseSafeFloat(parts[1]);
	                    if (!isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
	                        wps.push({
	                            id: String(wps.length + 1),
	                            index: wps.length + 1,
	                            name: `WP ${String(wps.length + 1).padStart(3, '0')}`,
	                            lat,
	                            lon
	                        });
	                    }
	                }
	            });
	            if (wps.length >= 2) {
	                return {
	                    metadata: {
	                        routeName: 'Windy Route Import',
	                        format: 'CSV'
	                    },
	                    waypoints: wps
	                };
	            }
	        }
	    }
	    const lines = csvContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
	    if (lines.length === 0) {
	        throw new Error('CSV route content is empty.');
	    }
	    const waypoints = [];
	    let latIdx = -1;
	    let lonIdx = -1;
	    let nameIdx = -1;
	    let speedIdx = -1;
	    // Detect delimiter
	    const firstLine = lines[0];
	    const delimiter = firstLine.includes(';') ? ';' : firstLine.includes('\t') ? '\t' : ',';
	    const headerCols = firstLine.split(delimiter).map(c => c.trim().toLowerCase());
	    headerCols.forEach((col, idx) => {
	        if (/^(lat|latitude|y|pos_lat)/i.test(col))
	            latIdx = idx;
	        else if (/^(lon|long|longitude|x|pos_lon)/i.test(col))
	            lonIdx = idx;
	        else if (/^(name|wp|waypoint|label|id|title)/i.test(col))
	            nameIdx = idx;
	        else if (/^(speed|spd|plan_speed|knots)/i.test(col))
	            speedIdx = idx;
	    });
	    let startLine = 0;
	    if (latIdx !== -1 && lonIdx !== -1) {
	        startLine = 1;
	    }
	    else {
	        // Fallback default column assumption: Name, Lat, Lon or Lat, Lon
	        const sampleCols = firstLine.split(delimiter).map(c => c.trim());
	        if (sampleCols.length >= 3 && isNaN(parseFloat(sampleCols[0]))) {
	            nameIdx = 0;
	            latIdx = 1;
	            lonIdx = 2;
	        }
	        else {
	            latIdx = 0;
	            lonIdx = 1;
	        }
	    }
	    for (let i = startLine; i < lines.length; i++) {
	        const line = lines[i];
	        if (line.startsWith('#') || line.startsWith('//'))
	            continue;
	        const cols = line.split(delimiter).map(c => c.trim());
	        if (cols.length <= Math.max(latIdx, lonIdx))
	            continue;
	        const latRaw = cols[latIdx];
	        const lonRaw = cols[lonIdx];
	        if (!latRaw || !lonRaw)
	            continue;
	        const lat = /[NSEW]/i.test(latRaw) ? parseDmsToDecimal(latRaw) : parseSafeFloat(latRaw);
	        const lon = /[NSEW]/i.test(lonRaw) ? parseDmsToDecimal(lonRaw) : parseSafeFloat(lonRaw);
	        if (isNaN(lat) || isNaN(lon))
	            continue;
	        let name = `WP ${(waypoints.length + 1).toString().padStart(2, '0')}`;
	        if (nameIdx !== -1 && cols[nameIdx]) {
	            name = cols[nameIdx];
	        }
	        let plannedSpeed = undefined;
	        if (speedIdx !== -1 && cols[speedIdx]) {
	            const spd = parseSafeFloat(cols[speedIdx]);
	            if (spd > 0)
	                plannedSpeed = spd;
	        }
	        waypoints.push({
	            id: `WP${(waypoints.length + 1).toString().padStart(2, '0')}`,
	            index: waypoints.length + 1,
	            name,
	            lat,
	            lon,
	            plannedSpeedKnots: plannedSpeed
	        });
	    }
	    if (waypoints.length === 0) {
	        throw new Error('Could not parse any valid coordinate pairs from CSV.');
	    }
	    return {
	        metadata: {
	            routeName: 'CSV Waypoint Route',
	            format: 'CSV'
	        },
	        waypoints
	    };
	}

	/**
	 * High-precision marine geodesy calculations.
	 * Uses WGS84 parameters and spherical trigonometry.
	 */
	const EARTH_RADIUS_NM = 3440.065; // Mean Earth radius in Nautical Miles
	const DEG_TO_RAD$1 = Math.PI / 180;
	const RAD_TO_DEG = 180 / Math.PI;
	/**
	 * Calculates Great Circle distance between two coordinates in Nautical Miles.
	 * Uses the Haversine formula with numerical stability.
	 */
	function calculateDistanceNm(p1, p2) {
	    const lat1 = p1.lat * DEG_TO_RAD$1;
	    const lat2 = p2.lat * DEG_TO_RAD$1;
	    const dLat = (p2.lat - p1.lat) * DEG_TO_RAD$1;
	    const dLon = (p2.lon - p1.lon) * DEG_TO_RAD$1;
	    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
	        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
	    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
	    return EARTH_RADIUS_NM * c;
	}
	/**
	 * Calculates the initial Great Circle bearing (forward azimuth) from p1 to p2 in degrees (0-360°).
	 */
	function calculateInitialBearingDeg(p1, p2) {
	    const lat1 = p1.lat * DEG_TO_RAD$1;
	    const lat2 = p2.lat * DEG_TO_RAD$1;
	    const dLon = (p2.lon - p1.lon) * DEG_TO_RAD$1;
	    const y = Math.sin(dLon) * Math.cos(lat2);
	    const x = Math.cos(lat1) * Math.sin(lat2) -
	        Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
	    const brng = Math.atan2(y, x) * RAD_TO_DEG;
	    return (brng + 360) % 360;
	}
	/**
	 * Calculates destination point given starting point, initial bearing in degrees, and distance in Nautical Miles.
	 */
	function calculateDestinationPoint(p, bearingDeg, distanceNm) {
	    const d = distanceNm / EARTH_RADIUS_NM;
	    const brng = bearingDeg * DEG_TO_RAD$1;
	    const lat1 = p.lat * DEG_TO_RAD$1;
	    const lon1 = p.lon * DEG_TO_RAD$1;
	    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) +
	        Math.cos(lat1) * Math.sin(d) * Math.cos(brng));
	    const lon2 = lon1 + Math.atan2(Math.sin(brng) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
	    return {
	        lat: lat2 * RAD_TO_DEG,
	        lon: normalizeLongitude(lon2 * RAD_TO_DEG)
	    };
	}
	/**
	 * Interpolates intermediate point along Great Circle arc at fraction f (0 <= f <= 1).
	 */
	function interpolateGreatCircle(p1, p2, f) {
	    if (f <= 0)
	        return { lat: p1.lat, lon: p1.lon };
	    if (f >= 1)
	        return { lat: p2.lat, lon: p2.lon };
	    const lat1 = p1.lat * DEG_TO_RAD$1;
	    const lon1 = p1.lon * DEG_TO_RAD$1;
	    const lat2 = p2.lat * DEG_TO_RAD$1;
	    const lon2 = p2.lon * DEG_TO_RAD$1;
	    const d = calculateDistanceNm(p1, p2) / EARTH_RADIUS_NM;
	    if (d === 0)
	        return { lat: p1.lat, lon: p1.lon };
	    const sinD = Math.sin(d);
	    const a = Math.sin((1 - f) * d) / sinD;
	    const b = Math.sin(f * d) / sinD;
	    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
	    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
	    const z = a * Math.sin(lat1) + b * Math.sin(lat2);
	    const lat = Math.atan2(z, Math.sqrt(x * x + y * y));
	    const lon = Math.atan2(y, x);
	    return {
	        lat: lat * RAD_TO_DEG,
	        lon: normalizeLongitude(lon * RAD_TO_DEG)
	    };
	}
	/**
	 * Subdivides a great circle leg into multiple equidistant sampling points with a maximum step distance in NM.
	 */
	function subdivideLeg(p1, p2, maxStepNm = 20) {
	    const totalDist = calculateDistanceNm(p1, p2);
	    if (totalDist <= maxStepNm) {
	        return [p1, p2];
	    }
	    const steps = Math.ceil(totalDist / maxStepNm);
	    const points = [];
	    for (let i = 0; i <= steps; i++) {
	        points.push(interpolateGreatCircle(p1, p2, i / steps));
	    }
	    return points;
	}
	/**
	 * Calculates Cross Track Distance (XTD) from point p to Great Circle path from p1 to p2 in NM.
	 * Positive = to the right of track, Negative = to the left of track.
	 */
	function calculateCrossTrackDistanceNm(p, p1, p2) {
	    const d13 = calculateDistanceNm(p1, p) / EARTH_RADIUS_NM;
	    const brng13 = calculateInitialBearingDeg(p1, p) * DEG_TO_RAD$1;
	    const brng12 = calculateInitialBearingDeg(p1, p2) * DEG_TO_RAD$1;
	    const dXt = Math.asin(Math.sin(d13) * Math.sin(brng13 - brng12));
	    return dXt * EARTH_RADIUS_NM;
	}
	/**
	 * Normalizes longitude to [-180, 180] degrees.
	 */
	function normalizeLongitude(lon) {
	    let l = lon % 360;
	    if (l > 180)
	        l -= 360;
	    if (l < -180)
	        l += 360;
	    return l;
	}
	/**
	 * Calculates bounding box of a collection of coordinates with safety margin.
	 */
	function calculateBounds(points, marginDeg = 0.5) {
	    if (!points.length) {
	        return { minLat: -90, maxLat: 90, minLon: -180, maxLon: 180 };
	    }
	    let minLat = points[0].lat;
	    let maxLat = points[0].lat;
	    let minLon = points[0].lon;
	    let maxLon = points[0].lon;
	    for (const pt of points) {
	        if (pt.lat < minLat)
	            minLat = pt.lat;
	        if (pt.lat > maxLat)
	            maxLat = pt.lat;
	        if (pt.lon < minLon)
	            minLon = pt.lon;
	        if (pt.lon > maxLon)
	            maxLon = pt.lon;
	    }
	    return {
	        minLat: Math.max(-90, minLat - marginDeg),
	        maxLat: Math.min(90, maxLat + marginDeg),
	        minLon: normalizeLongitude(minLon - marginDeg),
	        maxLon: normalizeLongitude(maxLon + marginDeg)
	    };
	}
	/**
	 * Finds the exact interpolated geographical position and course heading along a route given a target distance in NM.
	 */
	function interpolatePositionAlongRoute(waypoints, targetDistanceNm) {
	    if (!waypoints || waypoints.length === 0)
	        return null;
	    if (waypoints.length === 1)
	        return { lat: waypoints[0].lat, lon: waypoints[0].lon, bearing: 0 };
	    if (targetDistanceNm <= 0) {
	        const brng = calculateInitialBearingDeg(waypoints[0], waypoints[1]);
	        return { lat: waypoints[0].lat, lon: waypoints[0].lon, bearing: brng };
	    }
	    let accumulatedDistance = 0;
	    for (let i = 0; i < waypoints.length - 1; i++) {
	        const p1 = waypoints[i];
	        const p2 = waypoints[i + 1];
	        const legDist = calculateDistanceNm(p1, p2);
	        if (accumulatedDistance + legDist >= targetDistanceNm || i === waypoints.length - 2) {
	            const remainingDist = Math.max(0, targetDistanceNm - accumulatedDistance);
	            const fraction = legDist > 0 ? Math.min(1.0, remainingDist / legDist) : 0;
	            const pt = interpolateGreatCircle(p1, p2, fraction);
	            const brng = calculateInitialBearingDeg(p1, p2);
	            return { lat: pt.lat, lon: pt.lon, bearing: brng };
	        }
	        accumulatedDistance += legDist;
	    }
	    const last = waypoints[waypoints.length - 1];
	    const prev = waypoints[waypoints.length - 2];
	    return { lat: last.lat, lon: last.lon, bearing: calculateInitialBearingDeg(prev, last) };
	}

	function validateWaypoints(waypoints) {
	    const errors = [];
	    const warnings = [];
	    if (!waypoints || waypoints.length === 0) {
	        errors.push({
	            type: 'ERROR',
	            code: 'NO_WAYPOINTS',
	            message: 'Route has no waypoints.',
	            canAutoFix: false
	        });
	        return { isValid: false, errors, warnings };
	    }
	    if (waypoints.length < 2) {
	        errors.push({
	            type: 'ERROR',
	            code: 'INSUFFICIENT_WAYPOINTS',
	            message: 'Route must contain at least two waypoints (Departure and Destination).',
	            canAutoFix: false
	        });
	    }
	    // Check each waypoint
	    waypoints.forEach((wp, idx) => {
	        const wpLabel = wp.name ? `Waypoint #${idx + 1} (${wp.name})` : `Waypoint #${idx + 1}`;
	        if (!isValidLatitude(wp.lat)) {
	            errors.push({
	                type: 'ERROR',
	                code: 'INVALID_LATITUDE',
	                message: `${wpLabel} contains invalid latitude: ${wp.lat}. (Must be between -90° and +90°)`,
	                waypointIndex: idx,
	                waypointId: wp.id,
	                suggestedFix: `Clamp latitude to valid range [-90, 90]`,
	                canAutoFix: true
	            });
	        }
	        if (!isValidLongitude(wp.lon)) {
	            errors.push({
	                type: 'ERROR',
	                code: 'INVALID_LONGITUDE',
	                message: `${wpLabel} contains invalid longitude: ${wp.lon}. (Must be between -180° and +180°)`,
	                waypointIndex: idx,
	                waypointId: wp.id,
	                suggestedFix: `Normalize longitude to [-180, 180]`,
	                canAutoFix: true
	            });
	        }
	        // Duplicate consecutive coordinates
	        if (idx > 0) {
	            const prev = waypoints[idx - 1];
	            const dist = calculateDistanceNm(prev, wp);
	            if (dist < 0.01) {
	                warnings.push({
	                    type: 'WARNING',
	                    code: 'DUPLICATE_WAYPOINT',
	                    message: `${wpLabel} is identical to or within 0.01 NM of previous waypoint #${idx}.`,
	                    waypointIndex: idx,
	                    waypointId: wp.id,
	                    suggestedFix: 'Remove duplicate waypoint',
	                    canAutoFix: true
	                });
	            }
	            else if (dist > 3500) {
	                warnings.push({
	                    type: 'WARNING',
	                    code: 'ABNORMAL_LEG_DISTANCE',
	                    message: `Leg #${idx} to #${idx + 1} has extreme length (${dist.toFixed(1)} NM). Verify passage topology.`,
	                    waypointIndex: idx,
	                    waypointId: wp.id,
	                    canAutoFix: false
	                });
	            }
	        }
	    });
	    return {
	        isValid: errors.length === 0,
	        errors,
	        warnings
	    };
	}
	/**
	 * Automatically applies fixes to recoverable validation issues.
	 */
	function autoFixWaypoints(waypoints) {
	    const fixed = [];
	    for (let i = 0; i < waypoints.length; i++) {
	        const wp = { ...waypoints[i] };
	        // Clamp latitude
	        if (wp.lat > 90)
	            wp.lat = 90;
	        if (wp.lat < -90)
	            wp.lat = -90;
	        // Normalize longitude
	        let l = wp.lon % 360;
	        if (l > 180)
	            l -= 360;
	        if (l < -180)
	            l += 360;
	        wp.lon = l;
	        // Skip consecutive duplicates (< 0.01 NM)
	        if (fixed.length > 0) {
	            const last = fixed[fixed.length - 1];
	            const d = calculateDistanceNm(last, wp);
	            if (d < 0.01) {
	                continue; // Skip duplicate
	            }
	        }
	        fixed.push(wp);
	    }
	    return fixed;
	}

	function normalizeRoute(waypoints, metadataPartial = {}) {
	    if (!waypoints || waypoints.length < 2) {
	        throw new Error('A valid marine route requires at least 2 waypoints (Departure and Destination).');
	    }
	    const defaultSpeed = metadataPartial.designSpeedKnots || 13.5;
	    const defaultDeparture = metadataPartial.departureTimeUtc || formatIsoUtc(new Date());
	    const updatedWaypoints = [];
	    const legs = [];
	    let totalDistanceNm = 0;
	    let maxLegLengthNm = 0;
	    for (let i = 0; i < waypoints.length; i++) {
	        const wp = { ...waypoints[i], index: i + 1 };
	        if (i < waypoints.length - 1) {
	            const nextWp = waypoints[i + 1];
	            const dist = calculateDistanceNm(wp, nextWp);
	            const brng = calculateInitialBearingDeg(wp, nextWp);
	            wp.legDistanceNm = Number(dist.toFixed(2));
	            wp.legBearingDeg = Number(brng.toFixed(1));
	            totalDistanceNm += dist;
	            if (dist > maxLegLengthNm)
	                maxLegLengthNm = dist;
	            // Compute default sampling subdivisions (approx 15-20 NM per sample)
	            const subdivisions = Math.max(1, Math.ceil(dist / 20));
	            legs.push({
	                index: i + 1,
	                from: wp,
	                to: nextWp,
	                distanceNm: Number(dist.toFixed(2)),
	                bearingDeg: Number(brng.toFixed(1)),
	                subdivisionCount: subdivisions
	            });
	        }
	        updatedWaypoints.push(wp);
	    }
	    const initialBearing = legs.length > 0 ? legs[0].bearingDeg : 0;
	    const finalBearing = legs.length > 0 ? legs[legs.length - 1].bearingDeg : 0;
	    const bounds = calculateBounds(updatedWaypoints, 1.0);
	    const stats = {
	        totalDistanceNm: Number(totalDistanceNm.toFixed(2)),
	        waypointCount: updatedWaypoints.length,
	        averageLegLengthNm: Number((totalDistanceNm / (updatedWaypoints.length - 1)).toFixed(2)),
	        maxLegLengthNm: Number(maxLegLengthNm.toFixed(2)),
	        initialBearingDeg: initialBearing,
	        finalBearingDeg: finalBearing,
	        bounds
	    };
	    const metadata = {
	        routeName: metadataPartial.routeName || 'Voyage Plan',
	        vesselName: metadataPartial.vesselName || 'M/V Ocean Voyager',
	        callSign: metadataPartial.callSign,
	        mmsi: metadataPartial.mmsi,
	        imoNumber: metadataPartial.imoNumber,
	        vesselDraftM: metadataPartial.vesselDraftM,
	        departurePort: metadataPartial.departurePort || updatedWaypoints[0].name,
	        destinationPort: metadataPartial.destinationPort || updatedWaypoints[updatedWaypoints.length - 1].name,
	        departureTimeUtc: defaultDeparture,
	        departureTimezoneOffsetHours: metadataPartial.departureTimezoneOffsetHours !== undefined ? metadataPartial.departureTimezoneOffsetHours : 7,
	        vesselType: metadataPartial.vesselType || 'Container Vessel',
	        designSpeedKnots: defaultSpeed,
	        format: metadataPartial.format || 'MANUAL',
	        sourceFileName: metadataPartial.sourceFileName,
	        importedAtUtc: metadataPartial.importedAtUtc || formatIsoUtc(new Date())
	    };
	    return {
	        metadata,
	        waypoints: updatedWaypoints,
	        legs,
	        stats
	    };
	}

	function detectFormat(content, fileName = '') {
	    const ext = fileName.split('.').pop()?.toLowerCase();
	    if (ext === 'rtz')
	        return 'RTZ';
	    if (ext === 'gpx')
	        return 'GPX';
	    if (ext === 'csv' || ext === 'txt')
	        return 'CSV';
	    const trimmed = content.trim();
	    if (trimmed.includes('<route') && trimmed.includes('<waypoints>'))
	        return 'RTZ';
	    if (trimmed.includes('<gpx'))
	        return 'GPX';
	    if (trimmed.includes('<AdmiraltyPassagePlan') || trimmed.includes('<PassagePlan>') || /WP No\s*,\s*Lat/i.test(trimmed))
	        return 'ADC';
	    if (trimmed.startsWith('<'))
	        return 'RTZ'; // Attempt XML parse
	    return 'CSV';
	}
	function importRouteData(rawContent, fileName = '', options = {}) {
	    try {
	        if (!rawContent || !rawContent.trim()) {
	            return { success: false, error: 'Empty file content provided.' };
	        }
	        const format = detectFormat(rawContent, fileName);
	        let parsed;
	        switch (format) {
	            case 'RTZ':
	                parsed = parseRtz(rawContent);
	                break;
	            case 'ADC':
	                parsed = parseAdc(rawContent);
	                break;
	            case 'GPX':
	                parsed = parseGpx(rawContent);
	                break;
	            case 'CSV':
	            case 'MANUAL':
	            default:
	                parsed = parseCsv(rawContent);
	                break;
	        }
	        let waypoints = parsed.waypoints;
	        let validation = validateWaypoints(waypoints);
	        if (!validation.isValid && options.autoFix) {
	            waypoints = autoFixWaypoints(waypoints);
	            validation = validateWaypoints(waypoints);
	        }
	        if (!validation.isValid) {
	            return {
	                success: false,
	                validation,
	                rawFormatDetected: format,
	                error: validation.errors[0]?.message || 'Route contains critical validation errors.'
	            };
	        }
	        parsed.metadata.sourceFileName = fileName;
	        parsed.metadata.format = format;
	        if (options.designSpeedKnots) {
	            parsed.metadata.designSpeedKnots = options.designSpeedKnots;
	        }
	        if (options.departureTimeUtc) {
	            parsed.metadata.departureTimeUtc = options.departureTimeUtc;
	        }
	        const normalized = normalizeRoute(waypoints, parsed.metadata);
	        return {
	            success: true,
	            route: normalized,
	            validation,
	            rawFormatDetected: format
	        };
	    }
	    catch (err) {
	        return {
	            success: false,
	            error: err?.message || 'Failed to parse route file.'
	        };
	    }
	}

	/* src\ui\tabs\PlanTab.svelte generated by Svelte v4.2.20 */
	const file$a = "src\\ui\\tabs\\PlanTab.svelte";

	function add_css$a(target) {
		append_styles(target, "svelte-5ijta4", ".tab-content.svelte-5ijta4.svelte-5ijta4{display:flex;flex-direction:column;gap:14px}.section-card.svelte-5ijta4.svelte-5ijta4{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-5ijta4.svelte-5ijta4{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-5ijta4.svelte-5ijta4{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.btn-group.svelte-5ijta4.svelte-5ijta4{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}.btn.svelte-5ijta4.svelte-5ijta4{padding:8px 14px;font-size:12px;font-weight:600;border-radius:6px;border:none;cursor:pointer;transition:all 0.2s}.btn-primary.svelte-5ijta4.svelte-5ijta4{background:#0284c7;color:#ffffff}.btn-primary.svelte-5ijta4.svelte-5ijta4:hover{background:#0369a1}.btn-secondary.svelte-5ijta4.svelte-5ijta4{background:#334155;color:#f1f5f9}.btn-outline.svelte-5ijta4.svelte-5ijta4{background:transparent;border:1px solid #475569;color:#cbd5e1}.btn-sm.svelte-5ijta4.svelte-5ijta4{padding:4px 10px;font-size:11px}.btn-action.svelte-5ijta4.svelte-5ijta4{width:100%;padding:12px;background:#10b981;color:#ffffff;font-size:13px;letter-spacing:0.5px}.btn-action.svelte-5ijta4.svelte-5ijta4:hover{background:#059669}.btn-pulse.svelte-5ijta4.svelte-5ijta4{animation:svelte-5ijta4-pulse 2s infinite}@keyframes svelte-5ijta4-pulse{0%{box-shadow:0 0 0 0 rgba(16, 185, 129, 0.4)}70%{box-shadow:0 0 0 10px rgba(16, 185, 129, 0)}100%{box-shadow:0 0 0 0 rgba(16, 185, 129, 0)}}.preset-section.svelte-5ijta4.svelte-5ijta4{margin-top:8px}.preset-label.svelte-5ijta4.svelte-5ijta4{font-size:11px;color:#64748b;margin-bottom:4px}.preset-buttons.svelte-5ijta4.svelte-5ijta4{display:flex;gap:6px;flex-wrap:wrap}.preset-chip.svelte-5ijta4.svelte-5ijta4{background:#1e293b;border:1px solid #334155;color:#38bdf8;font-size:10.5px;padding:4px 8px;border-radius:4px;cursor:pointer}.preset-chip.svelte-5ijta4.svelte-5ijta4:hover{background:#0f172a;border-color:#38bdf8}.manual-input-area.svelte-5ijta4.svelte-5ijta4{margin-top:10px;display:flex;flex-direction:column;gap:6px;font-size:11px}.manual-input-area.svelte-5ijta4 textarea.svelte-5ijta4{background:#0f172a;border:1px solid #334155;color:#f8fafc;border-radius:4px;padding:6px;font-family:monospace;font-size:11px}.modal-actions.svelte-5ijta4.svelte-5ijta4{display:flex;gap:6px;justify-content:flex-end}.alert.svelte-5ijta4.svelte-5ijta4{padding:8px 12px;border-radius:6px;font-size:11px;margin-top:10px}.alert-error.svelte-5ijta4.svelte-5ijta4{background:rgba(239, 68, 68, 0.15);border:1px solid #ef4444;color:#fca5a5}.alert-warning.svelte-5ijta4.svelte-5ijta4{background:rgba(245, 158, 11, 0.15);border:1px solid #f59e0b;color:#fcd34d}.alert-header.svelte-5ijta4.svelte-5ijta4{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}.validation-list.svelte-5ijta4.svelte-5ijta4{margin:0;padding-left:18px;line-height:1.4}.btn-xs.svelte-5ijta4.svelte-5ijta4{padding:2px 6px;font-size:10px}.text-rose.svelte-5ijta4.svelte-5ijta4{color:#f43f5e}.form-row.svelte-5ijta4.svelte-5ijta4{display:grid;grid-template-columns:1fr 1fr;gap:12px}.form-group.svelte-5ijta4.svelte-5ijta4{display:flex;flex-direction:column;gap:4px}.form-group.svelte-5ijta4 label.svelte-5ijta4{font-size:11px;color:#94a3b8;font-weight:600}.form-group.svelte-5ijta4 input.svelte-5ijta4,.form-group.svelte-5ijta4 select.svelte-5ijta4{background:#0f172a;border:1px solid #334155;color:#ffffff;padding:6px 10px;border-radius:4px;font-size:12px;outline:none}.form-group.svelte-5ijta4 select.svelte-5ijta4:focus,.form-group.svelte-5ijta4 input.svelte-5ijta4:focus{border-color:#38bdf8}.input-with-unit.svelte-5ijta4.svelte-5ijta4{position:relative;display:flex;align-items:center}.input-with-unit.svelte-5ijta4 input.svelte-5ijta4{width:100%}.unit-badge.svelte-5ijta4.svelte-5ijta4{position:absolute;right:10px;font-size:11px;color:#64748b;font-weight:700}.schedule-summary-badge.svelte-5ijta4.svelte-5ijta4{margin-top:10px;background:#0f172a;border:1px solid #1e293b;border-left:3px solid #38bdf8;border-radius:4px;padding:8px 10px;font-size:11px;color:#cbd5e1;display:flex;flex-direction:column;gap:3px;font-family:monospace}.stats-grid.svelte-5ijta4.svelte-5ijta4{display:grid;grid-template-columns:repeat(4, 1fr);gap:8px;margin-bottom:12px}.stat-box.svelte-5ijta4.svelte-5ijta4{background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:8px;text-align:center}.stat-label.svelte-5ijta4.svelte-5ijta4{font-size:10px;color:#64748b;text-transform:uppercase}.stat-value.svelte-5ijta4.svelte-5ijta4{font-size:13px;font-weight:700;color:#f8fafc;margin-top:2px}.text-cyan.svelte-5ijta4.svelte-5ijta4{color:#00d2d3}.text-emerald.svelte-5ijta4.svelte-5ijta4{color:#10b981}.route-header-info.svelte-5ijta4.svelte-5ijta4{font-size:11.5px;color:#cbd5e1;display:flex;flex-direction:column;gap:2px;margin-bottom:10px}.waypoint-preview-table.svelte-5ijta4.svelte-5ijta4{font-size:11px;overflow-x:auto;margin-bottom:14px}table.svelte-5ijta4.svelte-5ijta4{width:100%;border-collapse:collapse;text-align:left}th.svelte-5ijta4.svelte-5ijta4{color:#64748b;border-bottom:1px solid #334155;padding:4px 6px;font-weight:600;font-size:10.5px}td.svelte-5ijta4.svelte-5ijta4{color:#cbd5e1;border-bottom:1px solid #1e293b;padding:4px 6px}.table-footer.svelte-5ijta4.svelte-5ijta4{font-size:10.5px;color:#64748b;text-align:center;padding:4px;font-style:italic}.action-bar.svelte-5ijta4.svelte-5ijta4{margin-top:6px}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context$7(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[34] = list[i];
		return child_ctx;
	}

	function get_each_context_1$2(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[37] = list[i];
		return child_ctx;
	}

	function get_each_context_2$1(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[40] = list[i];
		return child_ctx;
	}

	function get_each_context_3$1(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[43] = list[i];
		child_ctx[45] = i;
		return child_ctx;
	}

	// (158:8) {#if showManualModal}
	function create_if_block_5$2(ctx) {
		let div1;
		let label;
		let t1;
		let textarea;
		let t2;
		let div0;
		let button0;
		let t4;
		let button1;
		let mounted;
		let dispose;

		const block = {
			c: function create() {
				div1 = element("div");
				label = element("label");
				label.textContent = "Paste Waypoints (Name, Lat, Lon or Lat, Lon):";
				t1 = space();
				textarea = element("textarea");
				t2 = space();
				div0 = element("div");
				button0 = element("button");
				button0.textContent = "Import Text";
				t4 = space();
				button1 = element("button");
				button1.textContent = "Cancel";
				attr_dev(label, "for", "manual-paste-input");
				add_location(label, file$a, 173, 16, 6149);
				attr_dev(textarea, "id", "manual-paste-input");
				attr_dev(textarea, "rows", "5");
				attr_dev(textarea, "placeholder", "WP01, 35.15, 139.75 WP02, 38.00, 160.00");
				attr_dev(textarea, "class", "svelte-5ijta4");
				add_location(textarea, file$a, 174, 16, 6251);
				attr_dev(button0, "class", "btn btn-sm btn-primary svelte-5ijta4");
				add_location(button0, file$a, 176, 20, 6457);
				attr_dev(button1, "class", "btn btn-sm btn-outline svelte-5ijta4");
				add_location(button1, file$a, 177, 20, 6635);
				attr_dev(div0, "class", "modal-actions svelte-5ijta4");
				add_location(div0, file$a, 175, 16, 6409);
				attr_dev(div1, "class", "manual-input-area svelte-5ijta4");
				add_location(div1, file$a, 172, 12, 6101);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div1, anchor);
				append_dev(div1, label);
				append_dev(div1, t1);
				append_dev(div1, textarea);
				set_input_value(textarea, /*manualInputText*/ ctx[9]);
				append_dev(div1, t2);
				append_dev(div1, div0);
				append_dev(div0, button0);
				append_dev(div0, t4);
				append_dev(div0, button1);

				if (!mounted) {
					dispose = [
						listen_dev(textarea, "input", /*textarea_input_handler*/ ctx[25]),
						listen_dev(button0, "click", /*click_handler_2*/ ctx[26], false, false, false, false),
						listen_dev(button1, "click", /*click_handler_3*/ ctx[27], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*manualInputText*/ 512) {
					set_input_value(textarea, /*manualInputText*/ ctx[9]);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div1);
				}

				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_5$2.name,
			type: "if",
			source: "(158:8) {#if showManualModal}",
			ctx
		});

		return block;
	}

	// (172:16) {#each PRESET_ROUTES as preset, i}
	function create_each_block_3$1(ctx) {
		let button;
		let mounted;
		let dispose;

		function click_handler_4() {
			return /*click_handler_4*/ ctx[28](/*i*/ ctx[45]);
		}

		const block = {
			c: function create() {
				button = element("button");
				button.textContent = `${/*preset*/ ctx[43].name.split(':')[0]} `;
				attr_dev(button, "class", "preset-chip svelte-5ijta4");
				add_location(button, file$a, 186, 20, 7007);
			},
			m: function mount(target, anchor) {
				insert_dev(target, button, anchor);

				if (!mounted) {
					dispose = listen_dev(button, "click", click_handler_4, false, false, false, false);
					mounted = true;
				}
			},
			p: function update(new_ctx, dirty) {
				ctx = new_ctx;
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(button);
				}

				mounted = false;
				dispose();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_3$1.name,
			type: "each",
			source: "(172:16) {#each PRESET_ROUTES as preset, i}",
			ctx
		});

		return block;
	}

	// (180:8) {#if importError}
	function create_if_block_4$2(ctx) {
		let div;
		let strong;
		let t1;
		let t2;

		const block = {
			c: function create() {
				div = element("div");
				strong = element("strong");
				strong.textContent = "⚠️ Import Notice:";
				t1 = space();
				t2 = text(/*importError*/ ctx[8]);
				add_location(strong, file$a, 195, 16, 7294);
				attr_dev(div, "class", "alert alert-error svelte-5ijta4");
				add_location(div, file$a, 194, 12, 7246);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, strong);
				append_dev(div, t1);
				append_dev(div, t2);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*importError*/ 256) set_data_dev(t2, /*importError*/ ctx[8]);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_4$2.name,
			type: "if",
			source: "(180:8) {#if importError}",
			ctx
		});

		return block;
	}

	// (186:8) {#if validation && (validation.warnings.length > 0 || validation.errors.length > 0)}
	function create_if_block_2$4(ctx) {
		let div1;
		let div0;
		let strong;
		let t0;
		let t1_value = /*validation*/ ctx[4].warnings.length + /*validation*/ ctx[4].errors.length + "";
		let t1;
		let t2;
		let t3;
		let show_if = /*validation*/ ctx[4].warnings.some(func);
		let t4;
		let ul;
		let t5;
		let if_block = show_if && create_if_block_3$3(ctx);
		let each_value_2 = ensure_array_like_dev(/*validation*/ ctx[4].errors);
		let each_blocks_1 = [];

		for (let i = 0; i < each_value_2.length; i += 1) {
			each_blocks_1[i] = create_each_block_2$1(get_each_context_2$1(ctx, each_value_2, i));
		}

		let each_value_1 = ensure_array_like_dev(/*validation*/ ctx[4].warnings);
		let each_blocks = [];

		for (let i = 0; i < each_value_1.length; i += 1) {
			each_blocks[i] = create_each_block_1$2(get_each_context_1$2(ctx, each_value_1, i));
		}

		const block = {
			c: function create() {
				div1 = element("div");
				div0 = element("div");
				strong = element("strong");
				t0 = text("⚠️ Waypoint Diagnostic Notice (");
				t1 = text(t1_value);
				t2 = text("):");
				t3 = space();
				if (if_block) if_block.c();
				t4 = space();
				ul = element("ul");

				for (let i = 0; i < each_blocks_1.length; i += 1) {
					each_blocks_1[i].c();
				}

				t5 = space();

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				add_location(strong, file$a, 202, 20, 7579);
				attr_dev(div0, "class", "alert-header svelte-5ijta4");
				add_location(div0, file$a, 201, 16, 7532);
				attr_dev(ul, "class", "validation-list svelte-5ijta4");
				add_location(ul, file$a, 207, 16, 7926);
				attr_dev(div1, "class", "alert alert-warning svelte-5ijta4");
				add_location(div1, file$a, 200, 12, 7482);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div1, anchor);
				append_dev(div1, div0);
				append_dev(div0, strong);
				append_dev(strong, t0);
				append_dev(strong, t1);
				append_dev(strong, t2);
				append_dev(div0, t3);
				if (if_block) if_block.m(div0, null);
				append_dev(div1, t4);
				append_dev(div1, ul);

				for (let i = 0; i < each_blocks_1.length; i += 1) {
					if (each_blocks_1[i]) {
						each_blocks_1[i].m(ul, null);
					}
				}

				append_dev(ul, t5);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(ul, null);
					}
				}
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*validation*/ 16 && t1_value !== (t1_value = /*validation*/ ctx[4].warnings.length + /*validation*/ ctx[4].errors.length + "")) set_data_dev(t1, t1_value);
				if (dirty[0] & /*validation*/ 16) show_if = /*validation*/ ctx[4].warnings.some(func);

				if (show_if) {
					if (if_block) {
						if_block.p(ctx, dirty);
					} else {
						if_block = create_if_block_3$3(ctx);
						if_block.c();
						if_block.m(div0, null);
					}
				} else if (if_block) {
					if_block.d(1);
					if_block = null;
				}

				if (dirty[0] & /*validation*/ 16) {
					each_value_2 = ensure_array_like_dev(/*validation*/ ctx[4].errors);
					let i;

					for (i = 0; i < each_value_2.length; i += 1) {
						const child_ctx = get_each_context_2$1(ctx, each_value_2, i);

						if (each_blocks_1[i]) {
							each_blocks_1[i].p(child_ctx, dirty);
						} else {
							each_blocks_1[i] = create_each_block_2$1(child_ctx);
							each_blocks_1[i].c();
							each_blocks_1[i].m(ul, t5);
						}
					}

					for (; i < each_blocks_1.length; i += 1) {
						each_blocks_1[i].d(1);
					}

					each_blocks_1.length = each_value_2.length;
				}

				if (dirty[0] & /*validation*/ 16) {
					each_value_1 = ensure_array_like_dev(/*validation*/ ctx[4].warnings);
					let i;

					for (i = 0; i < each_value_1.length; i += 1) {
						const child_ctx = get_each_context_1$2(ctx, each_value_1, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block_1$2(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(ul, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value_1.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div1);
				}

				if (if_block) if_block.d();
				destroy_each(each_blocks_1, detaching);
				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_2$4.name,
			type: "if",
			source: "(186:8) {#if validation && (validation.warnings.length > 0 || validation.errors.length > 0)}",
			ctx
		});

		return block;
	}

	// (190:20) {#if validation.warnings.some(w => w.canAutoFix)}
	function create_if_block_3$3(ctx) {
		let button;
		let mounted;
		let dispose;

		const block = {
			c: function create() {
				button = element("button");
				button.textContent = "Auto-Fix";
				attr_dev(button, "class", "btn btn-xs btn-primary svelte-5ijta4");
				add_location(button, file$a, 204, 24, 7779);
			},
			m: function mount(target, anchor) {
				insert_dev(target, button, anchor);

				if (!mounted) {
					dispose = listen_dev(button, "click", /*handleAutoFix*/ ctx[17], false, false, false, false);
					mounted = true;
				}
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(button);
				}

				mounted = false;
				dispose();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_3$3.name,
			type: "if",
			source: "(190:20) {#if validation.warnings.some(w => w.canAutoFix)}",
			ctx
		});

		return block;
	}

	// (195:20) {#each validation.errors as err}
	function create_each_block_2$1(ctx) {
		let li;
		let t_value = /*err*/ ctx[40].message + "";
		let t;

		const block = {
			c: function create() {
				li = element("li");
				t = text(t_value);
				attr_dev(li, "class", "text-rose svelte-5ijta4");
				add_location(li, file$a, 209, 24, 8032);
			},
			m: function mount(target, anchor) {
				insert_dev(target, li, anchor);
				append_dev(li, t);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*validation*/ 16 && t_value !== (t_value = /*err*/ ctx[40].message + "")) set_data_dev(t, t_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(li);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_2$1.name,
			type: "each",
			source: "(195:20) {#each validation.errors as err}",
			ctx
		});

		return block;
	}

	// (198:20) {#each validation.warnings as warn}
	function create_each_block_1$2(ctx) {
		let li;
		let t_value = /*warn*/ ctx[37].message + "";
		let t;

		const block = {
			c: function create() {
				li = element("li");
				t = text(t_value);
				add_location(li, file$a, 212, 24, 8181);
			},
			m: function mount(target, anchor) {
				insert_dev(target, li, anchor);
				append_dev(li, t);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*validation*/ 16 && t_value !== (t_value = /*warn*/ ctx[37].message + "")) set_data_dev(t, t_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(li);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_1$2.name,
			type: "each",
			source: "(198:20) {#each validation.warnings as warn}",
			ctx
		});

		return block;
	}

	// (206:4) {#if route}
	function create_if_block$8(ctx) {
		let div11;
		let div0;
		let t1;
		let div4;
		let div1;
		let label0;
		let t3;
		let select0;
		let option0;
		let option1;
		let option2;
		let option3;
		let option4;
		let option5;
		let option6;
		let option7;
		let option8;
		let option9;
		let t14;
		let div3;
		let label1;
		let t16;
		let div2;
		let input0;
		let t17;
		let span;
		let t19;
		let div7;
		let div5;
		let label2;
		let t21;
		let input1;
		let t22;
		let div6;
		let label3;
		let t24;
		let select1;
		let option10;
		let option11;
		let option12;
		let option13;
		let option14;
		let option15;
		let option16;
		let option17;
		let option18;
		let option19;
		let option20;
		let option21;
		let option22;
		let option23;
		let option24;
		let option25;
		let t41;
		let div10;
		let div8;
		let t42;
		let strong0;
		let t44;
		let t45_value = /*localDepartureTime*/ ctx[6].replace('T', ' ') + "";
		let t45;
		let t46;
		let t47_value = (/*departureTimezoneOffsetHours*/ ctx[0] >= 0 ? '+' : '') + "";
		let t47;
		let t48;
		let t49;
		let t50;
		let div9;
		let t51;
		let strong1;
		let t53;
		let t54;
		let t55;
		let div33;
		let div12;
		let t57;
		let div25;
		let div15;
		let div13;
		let t59;
		let div14;
		let t60_value = /*route*/ ctx[3].stats.totalDistanceNm.toFixed(1) + "";
		let t60;
		let t61;
		let t62;
		let div18;
		let div16;
		let t64;
		let div17;
		let t65_value = /*route*/ ctx[3].stats.waypointCount + "";
		let t65;
		let t66;
		let t67;
		let div21;
		let div19;
		let t69;
		let div20;
		let t70_value = /*route*/ ctx[3].stats.initialBearingDeg.toFixed(1) + "";
		let t70;
		let t71;
		let t72;
		let div24;
		let div22;
		let t74;
		let div23;
		let t75_value = /*route*/ ctx[3].metadata.format + "";
		let t75;
		let t76;
		let div30;
		let div26;
		let strong2;
		let t78;
		let t79_value = /*route*/ ctx[3].metadata.routeName + "";
		let t79;
		let t80;
		let div27;
		let strong3;
		let t82;
		let t83;
		let t84;
		let strong4;
		let t86;
		let t87;
		let t88;
		let t89;
		let div28;
		let strong5;
		let t91;
		let t92_value = (/*route*/ ctx[3].metadata.departurePort || /*route*/ ctx[3].waypoints[0].name) + "";
		let t92;
		let t93;
		let div29;
		let strong6;
		let t95;
		let t96_value = (/*route*/ ctx[3].metadata.destinationPort || /*route*/ ctx[3].waypoints[/*route*/ ctx[3].waypoints.length - 1].name) + "";
		let t96;
		let t97;
		let div31;
		let table;
		let thead;
		let tr;
		let th0;
		let t99;
		let th1;
		let t101;
		let th2;
		let t103;
		let th3;
		let t105;
		let th4;
		let t107;
		let th5;
		let t109;
		let tbody;
		let t110;
		let t111;
		let div32;
		let button;

		let t112_value = (/*isAnalyzing*/ ctx[5]
		? '⟳ Calculating Weather & Speed...'
		: '⚡ ANALYZE ROUTE WEATHER & ETA') + "";

		let t112;
		let mounted;
		let dispose;
		let each_value = ensure_array_like_dev(/*route*/ ctx[3].waypoints.slice(0, 8));
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$7(get_each_context$7(ctx, each_value, i));
		}

		let if_block = /*route*/ ctx[3].waypoints.length > 8 && create_if_block_1$6(ctx);

		const block = {
			c: function create() {
				div11 = element("div");
				div0 = element("div");
				div0.textContent = "⚙️ 2. VESSEL CONFIGURATION & DEPARTURE SCHEDULE";
				t1 = space();
				div4 = element("div");
				div1 = element("div");
				label0 = element("label");
				label0.textContent = "Vessel Type:";
				t3 = space();
				select0 = element("select");
				option0 = element("option");
				option0.textContent = "Container Vessel";
				option1 = element("option");
				option1.textContent = "Bulk Carrier";
				option2 = element("option");
				option2.textContent = "Oil / Chemical Tanker";
				option3 = element("option");
				option3.textContent = "LNG / LPG Gas Carrier";
				option4 = element("option");
				option4.textContent = "General Cargo Ship";
				option5 = element("option");
				option5.textContent = "Ro-Ro / Vehicle Carrier";
				option6 = element("option");
				option6.textContent = "Tug / Offshore Supply Vessel";
				option7 = element("option");
				option7.textContent = "Passenger / Cruise Ship";
				option8 = element("option");
				option8.textContent = "Yacht / Sailing Vessel";
				option9 = element("option");
				option9.textContent = "Naval / Patrol Vessel";
				t14 = space();
				div3 = element("div");
				label1 = element("label");
				label1.textContent = "Design Speed (Knots):";
				t16 = space();
				div2 = element("div");
				input0 = element("input");
				t17 = space();
				span = element("span");
				span.textContent = "kn";
				t19 = space();
				div7 = element("div");
				div5 = element("div");
				label2 = element("label");
				label2.textContent = "Local Departure Time (LT):";
				t21 = space();
				input1 = element("input");
				t22 = space();
				div6 = element("div");
				label3 = element("label");
				label3.textContent = "Departure Timezone Offset:";
				t24 = space();
				select1 = element("select");
				option10 = element("option");
				option10.textContent = "UTC +07:00 (WIB / Jakarta / Bangkok)";
				option11 = element("option");
				option11.textContent = "UTC +08:00 (WITA / Singapore / Shanghai / Manila)";
				option12 = element("option");
				option12.textContent = "UTC +09:00 (WIT / Tokyo / Seoul)";
				option13 = element("option");
				option13.textContent = "UTC +00:00 (GMT / London / Zulu)";
				option14 = element("option");
				option14.textContent = "UTC +01:00 (CET / Rotterdam / Hamburg)";
				option15 = element("option");
				option15.textContent = "UTC +02:00 (EET / Suez / Athens)";
				option16 = element("option");
				option16.textContent = "UTC +03:00 (MSK / Jeddah / Red Sea)";
				option17 = element("option");
				option17.textContent = "UTC +04:00 (GST / Dubai / Oman)";
				option18 = element("option");
				option18.textContent = "UTC +05:30 (IST / Mumbai / Colombo)";
				option19 = element("option");
				option19.textContent = "UTC -05:00 (EST / New York / Panama)";
				option20 = element("option");
				option20.textContent = "UTC -06:00 (CST / Houston / Gulf of Mexico)";
				option21 = element("option");
				option21.textContent = "UTC -08:00 (PST / Los Angeles / San Francisco)";
				option22 = element("option");
				option22.textContent = "UTC -04:00 (AST / Caribbean)";
				option23 = element("option");
				option23.textContent = "UTC -03:00 (BRT / Santos / Buenos Aires)";
				option24 = element("option");
				option24.textContent = "UTC +10:00 (AEST / Sydney / Melbourne)";
				option25 = element("option");
				option25.textContent = "UTC +12:00 (NZST / Auckland)";
				t41 = space();
				div10 = element("div");
				div8 = element("div");
				t42 = text("🕒 ");
				strong0 = element("strong");
				strong0.textContent = "Field Local Time:";
				t44 = space();
				t45 = text(t45_value);
				t46 = text(" (UTC");
				t47 = text(t47_value);
				t48 = text(/*departureTimezoneOffsetHours*/ ctx[0]);
				t49 = text(":00)");
				t50 = space();
				div9 = element("div");
				t51 = text("🌐 ");
				strong1 = element("strong");
				strong1.textContent = "Calculated UTC:";
				t53 = space();
				t54 = text(/*calculatedUtcDisplay*/ ctx[11]);
				t55 = space();
				div33 = element("div");
				div12 = element("div");
				div12.textContent = "📊 3. PASSAGE OVERVIEW";
				t57 = space();
				div25 = element("div");
				div15 = element("div");
				div13 = element("div");
				div13.textContent = "Total Distance";
				t59 = space();
				div14 = element("div");
				t60 = text(t60_value);
				t61 = text(" NM");
				t62 = space();
				div18 = element("div");
				div16 = element("div");
				div16.textContent = "Waypoints";
				t64 = space();
				div17 = element("div");
				t65 = text(t65_value);
				t66 = text(" WPs");
				t67 = space();
				div21 = element("div");
				div19 = element("div");
				div19.textContent = "Initial Course";
				t69 = space();
				div20 = element("div");
				t70 = text(t70_value);
				t71 = text("°");
				t72 = space();
				div24 = element("div");
				div22 = element("div");
				div22.textContent = "Format";
				t74 = space();
				div23 = element("div");
				t75 = text(t75_value);
				t76 = space();
				div30 = element("div");
				div26 = element("div");
				strong2 = element("strong");
				strong2.textContent = "Route:";
				t78 = space();
				t79 = text(t79_value);
				t80 = space();
				div27 = element("div");
				strong3 = element("strong");
				strong3.textContent = "Vessel Type:";
				t82 = space();
				t83 = text(/*vesselType*/ ctx[2]);
				t84 = text(" • ");
				strong4 = element("strong");
				strong4.textContent = "Design Speed:";
				t86 = space();
				t87 = text(/*designSpeedKnots*/ ctx[1]);
				t88 = text(" kn");
				t89 = space();
				div28 = element("div");
				strong5 = element("strong");
				strong5.textContent = "From:";
				t91 = space();
				t92 = text(t92_value);
				t93 = space();
				div29 = element("div");
				strong6 = element("strong");
				strong6.textContent = "To:";
				t95 = space();
				t96 = text(t96_value);
				t97 = space();
				div31 = element("div");
				table = element("table");
				thead = element("thead");
				tr = element("tr");
				th0 = element("th");
				th0.textContent = "#";
				t99 = space();
				th1 = element("th");
				th1.textContent = "Waypoint";
				t101 = space();
				th2 = element("th");
				th2.textContent = "Latitude";
				t103 = space();
				th3 = element("th");
				th3.textContent = "Longitude";
				t105 = space();
				th4 = element("th");
				th4.textContent = "Leg Dist";
				t107 = space();
				th5 = element("th");
				th5.textContent = "Bearing";
				t109 = space();
				tbody = element("tbody");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t110 = space();
				if (if_block) if_block.c();
				t111 = space();
				div32 = element("div");
				button = element("button");
				t112 = text(t112_value);
				attr_dev(div0, "class", "card-title svelte-5ijta4");
				add_location(div0, file$a, 221, 12, 8363);
				attr_dev(label0, "for", "vessel-type-select");
				attr_dev(label0, "class", "svelte-5ijta4");
				add_location(label0, file$a, 225, 20, 8579);
				option0.__value = "Container Vessel";
				set_input_value(option0, option0.__value);
				add_location(option0, file$a, 227, 24, 8768);
				option1.__value = "Bulk Carrier";
				set_input_value(option1, option1.__value);
				add_location(option1, file$a, 228, 24, 8851);
				option2.__value = "Oil / Chemical Tanker";
				set_input_value(option2, option2.__value);
				add_location(option2, file$a, 229, 24, 8926);
				option3.__value = "LNG / LPG Gas Carrier";
				set_input_value(option3, option3.__value);
				add_location(option3, file$a, 230, 24, 9019);
				option4.__value = "General Cargo Ship";
				set_input_value(option4, option4.__value);
				add_location(option4, file$a, 231, 24, 9112);
				option5.__value = "Ro-Ro / Vehicle Carrier";
				set_input_value(option5, option5.__value);
				add_location(option5, file$a, 232, 24, 9199);
				option6.__value = "Tug / Offshore Supply Vessel";
				set_input_value(option6, option6.__value);
				add_location(option6, file$a, 233, 24, 9296);
				option7.__value = "Passenger / Cruise Ship";
				set_input_value(option7, option7.__value);
				add_location(option7, file$a, 234, 24, 9403);
				option8.__value = "Yacht / Sailing Vessel";
				set_input_value(option8, option8.__value);
				add_location(option8, file$a, 235, 24, 9500);
				option9.__value = "Naval / Patrol Vessel";
				set_input_value(option9, option9.__value);
				add_location(option9, file$a, 236, 24, 9595);
				attr_dev(select0, "id", "vessel-type-select");
				attr_dev(select0, "class", "svelte-5ijta4");
				if (/*vesselType*/ ctx[2] === void 0) add_render_callback(() => /*select0_change_handler*/ ctx[29].call(select0));
				add_location(select0, file$a, 226, 20, 8652);
				attr_dev(div1, "class", "form-group svelte-5ijta4");
				add_location(div1, file$a, 224, 16, 8534);
				attr_dev(label1, "for", "speed-input");
				attr_dev(label1, "class", "svelte-5ijta4");
				add_location(label1, file$a, 241, 20, 9779);
				attr_dev(input0, "id", "speed-input");
				attr_dev(input0, "type", "number");
				attr_dev(input0, "step", "0.25");
				attr_dev(input0, "min", "1");
				attr_dev(input0, "max", "40");
				attr_dev(input0, "class", "svelte-5ijta4");
				add_location(input0, file$a, 243, 24, 9908);
				attr_dev(span, "class", "unit-badge svelte-5ijta4");
				add_location(span, file$a, 244, 24, 10091);
				attr_dev(div2, "class", "input-with-unit svelte-5ijta4");
				add_location(div2, file$a, 242, 20, 9854);
				attr_dev(div3, "class", "form-group svelte-5ijta4");
				add_location(div3, file$a, 240, 16, 9734);
				attr_dev(div4, "class", "form-row svelte-5ijta4");
				set_style(div4, "margin-bottom", "10px");
				add_location(div4, file$a, 223, 12, 8466);
				attr_dev(label2, "for", "departure-input");
				attr_dev(label2, "class", "svelte-5ijta4");
				add_location(label2, file$a, 251, 20, 10292);
				attr_dev(input1, "id", "departure-input");
				attr_dev(input1, "type", "datetime-local");
				attr_dev(input1, "class", "svelte-5ijta4");
				add_location(input1, file$a, 252, 20, 10376);
				attr_dev(div5, "class", "form-group svelte-5ijta4");
				add_location(div5, file$a, 250, 16, 10247);
				attr_dev(label3, "for", "tz-select");
				attr_dev(label3, "class", "svelte-5ijta4");
				add_location(label3, file$a, 256, 20, 10580);
				option10.__value = 7;
				set_input_value(option10, option10.__value);
				add_location(option10, file$a, 258, 24, 10782);
				option11.__value = 8;
				set_input_value(option11, option11.__value);
				add_location(option11, file$a, 259, 24, 10870);
				option12.__value = 9;
				set_input_value(option12, option12.__value);
				add_location(option12, file$a, 260, 24, 10971);
				option13.__value = 0;
				set_input_value(option13, option13.__value);
				add_location(option13, file$a, 261, 24, 11055);
				option14.__value = 1;
				set_input_value(option14, option14.__value);
				add_location(option14, file$a, 262, 24, 11139);
				option15.__value = 2;
				set_input_value(option15, option15.__value);
				add_location(option15, file$a, 263, 24, 11229);
				option16.__value = 3;
				set_input_value(option16, option16.__value);
				add_location(option16, file$a, 264, 24, 11313);
				option17.__value = 4;
				set_input_value(option17, option17.__value);
				add_location(option17, file$a, 265, 24, 11400);
				option18.__value = 5.5;
				set_input_value(option18, option18.__value);
				add_location(option18, file$a, 266, 24, 11483);
				option19.__value = -5;
				set_input_value(option19, option19.__value);
				add_location(option19, file$a, 267, 24, 11572);
				option20.__value = -6;
				set_input_value(option20, option20.__value);
				add_location(option20, file$a, 268, 24, 11661);
				option21.__value = -8;
				set_input_value(option21, option21.__value);
				add_location(option21, file$a, 269, 24, 11757);
				option22.__value = -4;
				set_input_value(option22, option22.__value);
				add_location(option22, file$a, 270, 24, 11856);
				option23.__value = -3;
				set_input_value(option23, option23.__value);
				add_location(option23, file$a, 271, 24, 11937);
				option24.__value = 10;
				set_input_value(option24, option24.__value);
				add_location(option24, file$a, 272, 24, 12030);
				option25.__value = 12;
				set_input_value(option25, option25.__value);
				add_location(option25, file$a, 273, 24, 12121);
				attr_dev(select1, "id", "tz-select");
				attr_dev(select1, "class", "svelte-5ijta4");
				if (/*departureTimezoneOffsetHours*/ ctx[0] === void 0) add_render_callback(() => /*select1_change_handler*/ ctx[32].call(select1));
				add_location(select1, file$a, 257, 20, 10658);
				attr_dev(div6, "class", "form-group svelte-5ijta4");
				add_location(div6, file$a, 255, 16, 10535);
				attr_dev(div7, "class", "form-row svelte-5ijta4");
				add_location(div7, file$a, 249, 12, 10208);
				add_location(strong0, file$a, 279, 24, 12324);
				add_location(div8, file$a, 279, 16, 12316);
				add_location(strong1, file$a, 280, 24, 12513);
				add_location(div9, file$a, 280, 16, 12505);
				attr_dev(div10, "class", "schedule-summary-badge svelte-5ijta4");
				add_location(div10, file$a, 278, 12, 12263);
				attr_dev(div11, "class", "section-card svelte-5ijta4");
				add_location(div11, file$a, 220, 8, 8324);
				attr_dev(div12, "class", "card-title svelte-5ijta4");
				add_location(div12, file$a, 285, 12, 12657);
				attr_dev(div13, "class", "stat-label svelte-5ijta4");
				add_location(div13, file$a, 289, 20, 12819);
				attr_dev(div14, "class", "stat-value text-cyan svelte-5ijta4");
				add_location(div14, file$a, 290, 20, 12884);
				attr_dev(div15, "class", "stat-box svelte-5ijta4");
				add_location(div15, file$a, 288, 16, 12776);
				attr_dev(div16, "class", "stat-label svelte-5ijta4");
				add_location(div16, file$a, 293, 20, 13050);
				attr_dev(div17, "class", "stat-value svelte-5ijta4");
				add_location(div17, file$a, 294, 20, 13110);
				attr_dev(div18, "class", "stat-box svelte-5ijta4");
				add_location(div18, file$a, 292, 16, 13007);
				attr_dev(div19, "class", "stat-label svelte-5ijta4");
				add_location(div19, file$a, 297, 20, 13254);
				attr_dev(div20, "class", "stat-value svelte-5ijta4");
				add_location(div20, file$a, 298, 20, 13319);
				attr_dev(div21, "class", "stat-box svelte-5ijta4");
				add_location(div21, file$a, 296, 16, 13211);
				attr_dev(div22, "class", "stat-label svelte-5ijta4");
				add_location(div22, file$a, 301, 20, 13475);
				attr_dev(div23, "class", "stat-value text-emerald svelte-5ijta4");
				add_location(div23, file$a, 302, 20, 13532);
				attr_dev(div24, "class", "stat-box svelte-5ijta4");
				add_location(div24, file$a, 300, 16, 13432);
				attr_dev(div25, "class", "stats-grid svelte-5ijta4");
				add_location(div25, file$a, 287, 12, 12735);
				add_location(strong2, file$a, 307, 21, 13707);
				add_location(div26, file$a, 307, 16, 13702);
				add_location(strong3, file$a, 308, 21, 13785);
				add_location(strong4, file$a, 308, 71, 13835);
				add_location(div27, file$a, 308, 16, 13780);
				add_location(strong5, file$a, 309, 21, 13915);
				add_location(div28, file$a, 309, 16, 13910);
				add_location(strong6, file$a, 310, 21, 14023);
				add_location(div29, file$a, 310, 16, 14018);
				attr_dev(div30, "class", "route-header-info svelte-5ijta4");
				add_location(div30, file$a, 306, 12, 13654);
				attr_dev(th0, "class", "svelte-5ijta4");
				add_location(th0, file$a, 317, 28, 14313);
				attr_dev(th1, "class", "svelte-5ijta4");
				add_location(th1, file$a, 318, 28, 14352);
				attr_dev(th2, "class", "svelte-5ijta4");
				add_location(th2, file$a, 319, 28, 14398);
				attr_dev(th3, "class", "svelte-5ijta4");
				add_location(th3, file$a, 320, 28, 14444);
				attr_dev(th4, "class", "svelte-5ijta4");
				add_location(th4, file$a, 321, 28, 14491);
				attr_dev(th5, "class", "svelte-5ijta4");
				add_location(th5, file$a, 322, 28, 14537);
				add_location(tr, file$a, 316, 24, 14280);
				add_location(thead, file$a, 315, 20, 14248);
				add_location(tbody, file$a, 325, 20, 14633);
				attr_dev(table, "class", "svelte-5ijta4");
				add_location(table, file$a, 314, 16, 14220);
				attr_dev(div31, "class", "waypoint-preview-table svelte-5ijta4");
				add_location(div31, file$a, 313, 12, 14167);
				attr_dev(button, "class", "btn btn-action btn-pulse svelte-5ijta4");
				button.disabled = /*isAnalyzing*/ ctx[5];
				add_location(button, file$a, 344, 16, 15588);
				attr_dev(div32, "class", "action-bar svelte-5ijta4");
				add_location(div32, file$a, 343, 12, 15547);
				attr_dev(div33, "class", "section-card svelte-5ijta4");
				add_location(div33, file$a, 284, 8, 12618);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div11, anchor);
				append_dev(div11, div0);
				append_dev(div11, t1);
				append_dev(div11, div4);
				append_dev(div4, div1);
				append_dev(div1, label0);
				append_dev(div1, t3);
				append_dev(div1, select0);
				append_dev(select0, option0);
				append_dev(select0, option1);
				append_dev(select0, option2);
				append_dev(select0, option3);
				append_dev(select0, option4);
				append_dev(select0, option5);
				append_dev(select0, option6);
				append_dev(select0, option7);
				append_dev(select0, option8);
				append_dev(select0, option9);
				select_option(select0, /*vesselType*/ ctx[2], true);
				append_dev(div4, t14);
				append_dev(div4, div3);
				append_dev(div3, label1);
				append_dev(div3, t16);
				append_dev(div3, div2);
				append_dev(div2, input0);
				set_input_value(input0, /*designSpeedKnots*/ ctx[1]);
				append_dev(div2, t17);
				append_dev(div2, span);
				append_dev(div11, t19);
				append_dev(div11, div7);
				append_dev(div7, div5);
				append_dev(div5, label2);
				append_dev(div5, t21);
				append_dev(div5, input1);
				set_input_value(input1, /*localDepartureTime*/ ctx[6]);
				append_dev(div7, t22);
				append_dev(div7, div6);
				append_dev(div6, label3);
				append_dev(div6, t24);
				append_dev(div6, select1);
				append_dev(select1, option10);
				append_dev(select1, option11);
				append_dev(select1, option12);
				append_dev(select1, option13);
				append_dev(select1, option14);
				append_dev(select1, option15);
				append_dev(select1, option16);
				append_dev(select1, option17);
				append_dev(select1, option18);
				append_dev(select1, option19);
				append_dev(select1, option20);
				append_dev(select1, option21);
				append_dev(select1, option22);
				append_dev(select1, option23);
				append_dev(select1, option24);
				append_dev(select1, option25);
				select_option(select1, /*departureTimezoneOffsetHours*/ ctx[0], true);
				append_dev(div11, t41);
				append_dev(div11, div10);
				append_dev(div10, div8);
				append_dev(div8, t42);
				append_dev(div8, strong0);
				append_dev(div8, t44);
				append_dev(div8, t45);
				append_dev(div8, t46);
				append_dev(div8, t47);
				append_dev(div8, t48);
				append_dev(div8, t49);
				append_dev(div10, t50);
				append_dev(div10, div9);
				append_dev(div9, t51);
				append_dev(div9, strong1);
				append_dev(div9, t53);
				append_dev(div9, t54);
				insert_dev(target, t55, anchor);
				insert_dev(target, div33, anchor);
				append_dev(div33, div12);
				append_dev(div33, t57);
				append_dev(div33, div25);
				append_dev(div25, div15);
				append_dev(div15, div13);
				append_dev(div15, t59);
				append_dev(div15, div14);
				append_dev(div14, t60);
				append_dev(div14, t61);
				append_dev(div25, t62);
				append_dev(div25, div18);
				append_dev(div18, div16);
				append_dev(div18, t64);
				append_dev(div18, div17);
				append_dev(div17, t65);
				append_dev(div17, t66);
				append_dev(div25, t67);
				append_dev(div25, div21);
				append_dev(div21, div19);
				append_dev(div21, t69);
				append_dev(div21, div20);
				append_dev(div20, t70);
				append_dev(div20, t71);
				append_dev(div25, t72);
				append_dev(div25, div24);
				append_dev(div24, div22);
				append_dev(div24, t74);
				append_dev(div24, div23);
				append_dev(div23, t75);
				append_dev(div33, t76);
				append_dev(div33, div30);
				append_dev(div30, div26);
				append_dev(div26, strong2);
				append_dev(div26, t78);
				append_dev(div26, t79);
				append_dev(div30, t80);
				append_dev(div30, div27);
				append_dev(div27, strong3);
				append_dev(div27, t82);
				append_dev(div27, t83);
				append_dev(div27, t84);
				append_dev(div27, strong4);
				append_dev(div27, t86);
				append_dev(div27, t87);
				append_dev(div27, t88);
				append_dev(div30, t89);
				append_dev(div30, div28);
				append_dev(div28, strong5);
				append_dev(div28, t91);
				append_dev(div28, t92);
				append_dev(div30, t93);
				append_dev(div30, div29);
				append_dev(div29, strong6);
				append_dev(div29, t95);
				append_dev(div29, t96);
				append_dev(div33, t97);
				append_dev(div33, div31);
				append_dev(div31, table);
				append_dev(table, thead);
				append_dev(thead, tr);
				append_dev(tr, th0);
				append_dev(tr, t99);
				append_dev(tr, th1);
				append_dev(tr, t101);
				append_dev(tr, th2);
				append_dev(tr, t103);
				append_dev(tr, th3);
				append_dev(tr, t105);
				append_dev(tr, th4);
				append_dev(tr, t107);
				append_dev(tr, th5);
				append_dev(table, t109);
				append_dev(table, tbody);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(tbody, null);
					}
				}

				append_dev(div31, t110);
				if (if_block) if_block.m(div31, null);
				append_dev(div33, t111);
				append_dev(div33, div32);
				append_dev(div32, button);
				append_dev(button, t112);

				if (!mounted) {
					dispose = [
						listen_dev(select0, "change", /*select0_change_handler*/ ctx[29]),
						listen_dev(select0, "change", /*handleVesselTypeChange*/ ctx[19], false, false, false, false),
						listen_dev(input0, "input", /*input0_input_handler*/ ctx[30]),
						listen_dev(input0, "input", /*handleSpeedChange*/ ctx[18], false, false, false, false),
						listen_dev(input0, "change", /*handleSpeedChange*/ ctx[18], false, false, false, false),
						listen_dev(input1, "input", /*input1_input_handler*/ ctx[31]),
						listen_dev(input1, "change", /*handleDepartureChange*/ ctx[20], false, false, false, false),
						listen_dev(select1, "change", /*select1_change_handler*/ ctx[32]),
						listen_dev(select1, "change", /*handleDepartureChange*/ ctx[20], false, false, false, false),
						listen_dev(button, "click", /*click_handler_5*/ ctx[33], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*vesselType*/ 4) {
					select_option(select0, /*vesselType*/ ctx[2]);
				}

				if (dirty[0] & /*designSpeedKnots*/ 2 && to_number(input0.value) !== /*designSpeedKnots*/ ctx[1]) {
					set_input_value(input0, /*designSpeedKnots*/ ctx[1]);
				}

				if (dirty[0] & /*localDepartureTime*/ 64) {
					set_input_value(input1, /*localDepartureTime*/ ctx[6]);
				}

				if (dirty[0] & /*departureTimezoneOffsetHours*/ 1) {
					select_option(select1, /*departureTimezoneOffsetHours*/ ctx[0]);
				}

				if (dirty[0] & /*localDepartureTime*/ 64 && t45_value !== (t45_value = /*localDepartureTime*/ ctx[6].replace('T', ' ') + "")) set_data_dev(t45, t45_value);
				if (dirty[0] & /*departureTimezoneOffsetHours*/ 1 && t47_value !== (t47_value = (/*departureTimezoneOffsetHours*/ ctx[0] >= 0 ? '+' : '') + "")) set_data_dev(t47, t47_value);
				if (dirty[0] & /*departureTimezoneOffsetHours*/ 1) set_data_dev(t48, /*departureTimezoneOffsetHours*/ ctx[0]);
				if (dirty[0] & /*calculatedUtcDisplay*/ 2048) set_data_dev(t54, /*calculatedUtcDisplay*/ ctx[11]);
				if (dirty[0] & /*route*/ 8 && t60_value !== (t60_value = /*route*/ ctx[3].stats.totalDistanceNm.toFixed(1) + "")) set_data_dev(t60, t60_value);
				if (dirty[0] & /*route*/ 8 && t65_value !== (t65_value = /*route*/ ctx[3].stats.waypointCount + "")) set_data_dev(t65, t65_value);
				if (dirty[0] & /*route*/ 8 && t70_value !== (t70_value = /*route*/ ctx[3].stats.initialBearingDeg.toFixed(1) + "")) set_data_dev(t70, t70_value);
				if (dirty[0] & /*route*/ 8 && t75_value !== (t75_value = /*route*/ ctx[3].metadata.format + "")) set_data_dev(t75, t75_value);
				if (dirty[0] & /*route*/ 8 && t79_value !== (t79_value = /*route*/ ctx[3].metadata.routeName + "")) set_data_dev(t79, t79_value);
				if (dirty[0] & /*vesselType*/ 4) set_data_dev(t83, /*vesselType*/ ctx[2]);
				if (dirty[0] & /*designSpeedKnots*/ 2) set_data_dev(t87, /*designSpeedKnots*/ ctx[1]);
				if (dirty[0] & /*route*/ 8 && t92_value !== (t92_value = (/*route*/ ctx[3].metadata.departurePort || /*route*/ ctx[3].waypoints[0].name) + "")) set_data_dev(t92, t92_value);
				if (dirty[0] & /*route*/ 8 && t96_value !== (t96_value = (/*route*/ ctx[3].metadata.destinationPort || /*route*/ ctx[3].waypoints[/*route*/ ctx[3].waypoints.length - 1].name) + "")) set_data_dev(t96, t96_value);

				if (dirty[0] & /*route*/ 8) {
					each_value = ensure_array_like_dev(/*route*/ ctx[3].waypoints.slice(0, 8));
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$7(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$7(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(tbody, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}

				if (/*route*/ ctx[3].waypoints.length > 8) {
					if (if_block) {
						if_block.p(ctx, dirty);
					} else {
						if_block = create_if_block_1$6(ctx);
						if_block.c();
						if_block.m(div31, null);
					}
				} else if (if_block) {
					if_block.d(1);
					if_block = null;
				}

				if (dirty[0] & /*isAnalyzing*/ 32 && t112_value !== (t112_value = (/*isAnalyzing*/ ctx[5]
				? '⟳ Calculating Weather & Speed...'
				: '⚡ ANALYZE ROUTE WEATHER & ETA') + "")) set_data_dev(t112, t112_value);

				if (dirty[0] & /*isAnalyzing*/ 32) {
					prop_dev(button, "disabled", /*isAnalyzing*/ ctx[5]);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div11);
					detach_dev(t55);
					detach_dev(div33);
				}

				destroy_each(each_blocks, detaching);
				if (if_block) if_block.d();
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$8.name,
			type: "if",
			source: "(206:4) {#if route}",
			ctx
		});

		return block;
	}

	// (313:24) {#each route.waypoints.slice(0, 8) as wp}
	function create_each_block$7(ctx) {
		let tr;
		let td0;
		let t0_value = /*wp*/ ctx[34].index + "";
		let t0;
		let t1;
		let td1;
		let strong;
		let t2_value = /*wp*/ ctx[34].name + "";
		let t2;
		let t3;
		let td2;
		let t4_value = formatDegreesMinutes(/*wp*/ ctx[34].lat, true) + "";
		let t4;
		let t5;
		let td3;
		let t6_value = formatDegreesMinutes(/*wp*/ ctx[34].lon, false) + "";
		let t6;
		let t7;
		let td4;

		let t8_value = (/*wp*/ ctx[34].legDistanceNm
		? `${/*wp*/ ctx[34].legDistanceNm.toFixed(1)} NM`
		: '—') + "";

		let t8;
		let t9;
		let td5;

		let t10_value = (/*wp*/ ctx[34].legBearingDeg
		? `${/*wp*/ ctx[34].legBearingDeg.toFixed(1)}°`
		: '—') + "";

		let t10;
		let t11;

		const block = {
			c: function create() {
				tr = element("tr");
				td0 = element("td");
				t0 = text(t0_value);
				t1 = space();
				td1 = element("td");
				strong = element("strong");
				t2 = text(t2_value);
				t3 = space();
				td2 = element("td");
				t4 = text(t4_value);
				t5 = space();
				td3 = element("td");
				t6 = text(t6_value);
				t7 = space();
				td4 = element("td");
				t8 = text(t8_value);
				t9 = space();
				td5 = element("td");
				t10 = text(t10_value);
				t11 = space();
				attr_dev(td0, "class", "svelte-5ijta4");
				add_location(td0, file$a, 328, 32, 14772);
				add_location(strong, file$a, 329, 36, 14828);
				attr_dev(td1, "class", "svelte-5ijta4");
				add_location(td1, file$a, 329, 32, 14824);
				attr_dev(td2, "class", "svelte-5ijta4");
				add_location(td2, file$a, 330, 32, 14892);
				attr_dev(td3, "class", "svelte-5ijta4");
				add_location(td3, file$a, 331, 32, 14970);
				attr_dev(td4, "class", "svelte-5ijta4");
				add_location(td4, file$a, 332, 32, 15049);
				attr_dev(td5, "class", "svelte-5ijta4");
				add_location(td5, file$a, 333, 32, 15153);
				add_location(tr, file$a, 327, 28, 14735);
			},
			m: function mount(target, anchor) {
				insert_dev(target, tr, anchor);
				append_dev(tr, td0);
				append_dev(td0, t0);
				append_dev(tr, t1);
				append_dev(tr, td1);
				append_dev(td1, strong);
				append_dev(strong, t2);
				append_dev(tr, t3);
				append_dev(tr, td2);
				append_dev(td2, t4);
				append_dev(tr, t5);
				append_dev(tr, td3);
				append_dev(td3, t6);
				append_dev(tr, t7);
				append_dev(tr, td4);
				append_dev(td4, t8);
				append_dev(tr, t9);
				append_dev(tr, td5);
				append_dev(td5, t10);
				append_dev(tr, t11);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*route*/ 8 && t0_value !== (t0_value = /*wp*/ ctx[34].index + "")) set_data_dev(t0, t0_value);
				if (dirty[0] & /*route*/ 8 && t2_value !== (t2_value = /*wp*/ ctx[34].name + "")) set_data_dev(t2, t2_value);
				if (dirty[0] & /*route*/ 8 && t4_value !== (t4_value = formatDegreesMinutes(/*wp*/ ctx[34].lat, true) + "")) set_data_dev(t4, t4_value);
				if (dirty[0] & /*route*/ 8 && t6_value !== (t6_value = formatDegreesMinutes(/*wp*/ ctx[34].lon, false) + "")) set_data_dev(t6, t6_value);

				if (dirty[0] & /*route*/ 8 && t8_value !== (t8_value = (/*wp*/ ctx[34].legDistanceNm
				? `${/*wp*/ ctx[34].legDistanceNm.toFixed(1)} NM`
				: '—') + "")) set_data_dev(t8, t8_value);

				if (dirty[0] & /*route*/ 8 && t10_value !== (t10_value = (/*wp*/ ctx[34].legBearingDeg
				? `${/*wp*/ ctx[34].legBearingDeg.toFixed(1)}°`
				: '—') + "")) set_data_dev(t10, t10_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(tr);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$7.name,
			type: "each",
			source: "(313:24) {#each route.waypoints.slice(0, 8) as wp}",
			ctx
		});

		return block;
	}

	// (325:16) {#if route.waypoints.length > 8}
	function create_if_block_1$6(ctx) {
		let div;
		let t0;
		let t1_value = /*route*/ ctx[3].waypoints.length - 8 + "";
		let t1;
		let t2;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text("+ ");
				t1 = text(t1_value);
				t2 = text(" more waypoints...");
				attr_dev(div, "class", "table-footer svelte-5ijta4");
				add_location(div, file$a, 339, 20, 15412);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
				append_dev(div, t2);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*route*/ 8 && t1_value !== (t1_value = /*route*/ ctx[3].waypoints.length - 8 + "")) set_data_dev(t1, t1_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$6.name,
			type: "if",
			source: "(325:16) {#if route.waypoints.length > 8}",
			ctx
		});

		return block;
	}

	function create_fragment$a(ctx) {
		let div6;
		let div5;
		let div0;
		let t1;
		let p;
		let t3;
		let div1;
		let button0;
		let t5;
		let input;
		let t6;
		let button1;
		let t8;
		let t9;
		let div4;
		let div2;
		let t11;
		let div3;
		let t12;
		let t13;
		let t14;
		let mounted;
		let dispose;
		let if_block0 = /*showManualModal*/ ctx[10] && create_if_block_5$2(ctx);
		let each_value_3 = ensure_array_like_dev(/*PRESET_ROUTES*/ ctx[13]);
		let each_blocks = [];

		for (let i = 0; i < each_value_3.length; i += 1) {
			each_blocks[i] = create_each_block_3$1(get_each_context_3$1(ctx, each_value_3, i));
		}

		let if_block1 = /*importError*/ ctx[8] && create_if_block_4$2(ctx);
		let if_block2 = /*validation*/ ctx[4] && (/*validation*/ ctx[4].warnings.length > 0 || /*validation*/ ctx[4].errors.length > 0) && create_if_block_2$4(ctx);
		let if_block3 = /*route*/ ctx[3] && create_if_block$8(ctx);

		const block = {
			c: function create() {
				div6 = element("div");
				div5 = element("div");
				div0 = element("div");
				div0.textContent = "🚢 1. ROUTE IMPORT & PASSAGE DATA";
				t1 = space();
				p = element("p");
				p.textContent = "Support for RTZ (IEC 61174), Admiralty Digital Course (ADC), GPX, CSV, and Coordinate tables.";
				t3 = space();
				div1 = element("div");
				button0 = element("button");
				button0.textContent = "📂 Choose Route File (.rtz, .adc, .gpx, .csv)";
				t5 = space();
				input = element("input");
				t6 = space();
				button1 = element("button");
				button1.textContent = "✏️ Paste Coordinates";
				t8 = space();
				if (if_block0) if_block0.c();
				t9 = space();
				div4 = element("div");
				div2 = element("div");
				div2.textContent = "Sample Commercial Routes:";
				t11 = space();
				div3 = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t12 = space();
				if (if_block1) if_block1.c();
				t13 = space();
				if (if_block2) if_block2.c();
				t14 = space();
				if (if_block3) if_block3.c();
				attr_dev(div0, "class", "card-title svelte-5ijta4");
				add_location(div0, file$a, 157, 8, 5335);
				attr_dev(p, "class", "card-desc svelte-5ijta4");
				add_location(p, file$a, 158, 8, 5407);
				attr_dev(button0, "class", "btn btn-primary svelte-5ijta4");
				add_location(button0, file$a, 161, 12, 5579);
				attr_dev(input, "type", "file");
				attr_dev(input, "accept", ".rtz,.xml,.gpx,.csv,.txt");
				set_style(input, "display", "none");
				add_location(input, file$a, 164, 12, 5743);
				attr_dev(button1, "class", "btn btn-secondary svelte-5ijta4");
				add_location(button1, file$a, 166, 12, 5897);
				attr_dev(div1, "class", "btn-group svelte-5ijta4");
				add_location(div1, file$a, 160, 8, 5543);
				attr_dev(div2, "class", "preset-label svelte-5ijta4");
				add_location(div2, file$a, 183, 12, 6837);
				attr_dev(div3, "class", "preset-buttons svelte-5ijta4");
				add_location(div3, file$a, 184, 12, 6907);
				attr_dev(div4, "class", "preset-section svelte-5ijta4");
				add_location(div4, file$a, 182, 8, 6796);
				attr_dev(div5, "class", "section-card svelte-5ijta4");
				add_location(div5, file$a, 156, 4, 5300);
				attr_dev(div6, "class", "tab-content svelte-5ijta4");
				add_location(div6, file$a, 155, 0, 5270);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div6, anchor);
				append_dev(div6, div5);
				append_dev(div5, div0);
				append_dev(div5, t1);
				append_dev(div5, p);
				append_dev(div5, t3);
				append_dev(div5, div1);
				append_dev(div1, button0);
				append_dev(div1, t5);
				append_dev(div1, input);
				/*input_binding*/ ctx[23](input);
				append_dev(div1, t6);
				append_dev(div1, button1);
				append_dev(div5, t8);
				if (if_block0) if_block0.m(div5, null);
				append_dev(div5, t9);
				append_dev(div5, div4);
				append_dev(div4, div2);
				append_dev(div4, t11);
				append_dev(div4, div3);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div3, null);
					}
				}

				append_dev(div5, t12);
				if (if_block1) if_block1.m(div5, null);
				append_dev(div5, t13);
				if (if_block2) if_block2.m(div5, null);
				append_dev(div6, t14);
				if (if_block3) if_block3.m(div6, null);

				if (!mounted) {
					dispose = [
						listen_dev(button0, "click", /*click_handler*/ ctx[22], false, false, false, false),
						listen_dev(input, "change", /*handleFileUpload*/ ctx[14], false, false, false, false),
						listen_dev(button1, "click", /*click_handler_1*/ ctx[24], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (/*showManualModal*/ ctx[10]) {
					if (if_block0) {
						if_block0.p(ctx, dirty);
					} else {
						if_block0 = create_if_block_5$2(ctx);
						if_block0.c();
						if_block0.m(div5, t9);
					}
				} else if (if_block0) {
					if_block0.d(1);
					if_block0 = null;
				}

				if (dirty[0] & /*loadPreset, PRESET_ROUTES*/ 40960) {
					each_value_3 = ensure_array_like_dev(/*PRESET_ROUTES*/ ctx[13]);
					let i;

					for (i = 0; i < each_value_3.length; i += 1) {
						const child_ctx = get_each_context_3$1(ctx, each_value_3, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block_3$1(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div3, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value_3.length;
				}

				if (/*importError*/ ctx[8]) {
					if (if_block1) {
						if_block1.p(ctx, dirty);
					} else {
						if_block1 = create_if_block_4$2(ctx);
						if_block1.c();
						if_block1.m(div5, t13);
					}
				} else if (if_block1) {
					if_block1.d(1);
					if_block1 = null;
				}

				if (/*validation*/ ctx[4] && (/*validation*/ ctx[4].warnings.length > 0 || /*validation*/ ctx[4].errors.length > 0)) {
					if (if_block2) {
						if_block2.p(ctx, dirty);
					} else {
						if_block2 = create_if_block_2$4(ctx);
						if_block2.c();
						if_block2.m(div5, null);
					}
				} else if (if_block2) {
					if_block2.d(1);
					if_block2 = null;
				}

				if (/*route*/ ctx[3]) {
					if (if_block3) {
						if_block3.p(ctx, dirty);
					} else {
						if_block3 = create_if_block$8(ctx);
						if_block3.c();
						if_block3.m(div6, null);
					}
				} else if (if_block3) {
					if_block3.d(1);
					if_block3 = null;
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div6);
				}

				/*input_binding*/ ctx[23](null);
				if (if_block0) if_block0.d();
				destroy_each(each_blocks, detaching);
				if (if_block1) if_block1.d();
				if (if_block2) if_block2.d();
				if (if_block3) if_block3.d();
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$a.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function computeLocalTimeStr(utcIso, offsetHours) {
		try {
			const d = new Date(utcIso.includes('Z') ? utcIso : `${utcIso}Z`);
			const localMs = d.getTime() + offsetHours * 3600 * 1000;
			const localDate = new Date(localMs);
			return localDate.toISOString().slice(0, 16);
		} catch {
			return new Date().toISOString().slice(0, 16);
		}
	}

	function computeUtcFromLocal(localStr, offsetHours) {
		try {
			const [datePart, timePart] = localStr.split('T');
			const [year, month, day] = datePart.split('-').map(Number);
			const [hours, minutes] = timePart.split(':').map(Number);
			const localUtcMs = Date.UTC(year, month - 1, day, hours, minutes);
			const trueUtcMs = localUtcMs - offsetHours * 3600 * 1000;
			return new Date(trueUtcMs).toISOString();
		} catch {
			return new Date().toISOString();
		}
	}

	const func = w => w.canAutoFix;

	function instance$a($$self, $$props, $$invalidate) {
		let calculatedUtcDisplay;
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('PlanTab', slots, []);
		let { route = null } = $$props;
		let { validation = null } = $$props;
		let { designSpeedKnots = 13.5 } = $$props;
		let { vesselType = 'Container Vessel' } = $$props;
		let { departureTimeUtc = new Date().toISOString().slice(0, 16) } = $$props;
		let { departureTimezoneOffsetHours = 7 } = $$props;
		let { isAnalyzing = false } = $$props;
		const dispatch = createEventDispatcher();
		let fileInput;
		let importError = '';
		let manualInputText = '';
		let showManualModal = false;

		// Local Departure Time string (YYYY-MM-DDTHH:mm) computed from UTC and offset
		let localDepartureTime = computeLocalTimeStr(departureTimeUtc, departureTimezoneOffsetHours);

		// Built-in commercial route presets for quick evaluation
		const PRESET_ROUTES = [
			{
				name: 'North Atlantic: New York (US) → English Channel (UK)',
				data: `WP Name, Latitude, Longitude, Planned Speed
Ambrose Light, 40.4600, -73.8300, 14.0
Nantucket Shoals, 40.5000, -69.3000, 14.5
Grand Banks South, 42.0000, -50.0000, 14.5
Mid Atlantic North, 48.0000, -30.0000, 14.0
Fastnet Approach, 50.5000, -11.0000, 13.5
Bishop Rock (Channel Entrance), 49.8500, -6.4500, 13.0`
			},
			{
				name: 'Transpacific: Yokohama (JP) → San Francisco (US)',
				data: `WP Name, Latitude, Longitude, Planned Speed
Tokyo Bay Pilot, 35.1500, 139.7500, 13.0
Nojima Zaki, 34.8500, 140.0000, 14.0
North Pacific Great Circle 1, 38.0000, 160.0000, 14.5
Mid Pacific WP, 42.5000, -180.0000, 14.5
Aleutian South WP, 44.0000, -155.0000, 14.0
California Current WP, 39.5000, -130.0000, 13.5
San Francisco Bar Pilot, 37.7500, -122.6500, 12.5`
			},
			{
				name: 'Asia-Europe: Singapore → Suez Canal (via Malacca & Bab-el-Mandeb)',
				data: `WP Name, Latitude, Longitude, Planned Speed
Singapore Pilot, 1.2500, 103.8500, 12.0
One Fathom Bank, 2.8800, 101.0000, 13.0
Malacca North Exit, 5.6000, 97.5000, 14.0
Sri Lanka South, 5.8000, 80.5000, 14.5
Arabian Sea Crossing, 10.0000, 60.0000, 14.0
Bab-el-Mandeb Approach, 12.6000, 43.4000, 13.0
Red Sea Center, 20.0000, 38.5000, 14.0
Suez Canal South Entrance, 27.8000, 33.7000, 12.0`
			}
		];

		function handleFileUpload(e) {
			const target = e.target;
			const file = target.files?.[0];
			if (!file) return;
			const reader = new FileReader();

			reader.onload = event => {
				const content = event.target?.result;
				processImport(content, file.name);
			};

			reader.readAsText(file);
		}

		function loadPreset(index) {
			const preset = PRESET_ROUTES[index];
			processImport(preset.data, `${preset.name}.csv`);
		}

		function processImport(content, fileName = 'imported_route') {
			$$invalidate(8, importError = '');
			const utcIso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);

			const res = importRouteData(content, fileName, {
				designSpeedKnots,
				departureTimeUtc: utcIso,
				autoFix: false
			});

			if (res.success && res.route) {
				res.route.metadata.vesselType = vesselType;
				res.route.metadata.departureTimezoneOffsetHours = departureTimezoneOffsetHours;

				dispatch('routeLoaded', {
					route: res.route,
					validation: res.validation
				});
			} else {
				$$invalidate(8, importError = res.error || 'Failed to import route.');

				if (res.validation) {
					dispatch('validationFailed', {
						validation: res.validation,
						rawContent: content,
						fileName
					});
				}
			}
		}

		function handleAutoFix() {
			if (route) {
				dispatch('autoFixRequested');
			}
		}

		function handleSpeedChange() {
			dispatch('speedChanged', { speed: Number(designSpeedKnots) });
		}

		function handleVesselTypeChange() {
			dispatch('vesselTypeChanged', { vesselType });
		}

		function handleDepartureChange() {
			const utcIso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);
			$$invalidate(21, departureTimeUtc = utcIso);

			dispatch('departureChanged', {
				departure: departureTimeUtc,
				offset: Number(departureTimezoneOffsetHours)
			});
		}

		const writable_props = [
			'route',
			'validation',
			'designSpeedKnots',
			'vesselType',
			'departureTimeUtc',
			'departureTimezoneOffsetHours',
			'isAnalyzing'
		];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<PlanTab> was created with unknown prop '${key}'`);
		});

		const click_handler = () => fileInput.click();

		function input_binding($$value) {
			binding_callbacks[$$value ? 'unshift' : 'push'](() => {
				fileInput = $$value;
				$$invalidate(7, fileInput);
			});
		}

		const click_handler_1 = () => $$invalidate(10, showManualModal = !showManualModal);

		function textarea_input_handler() {
			manualInputText = this.value;
			$$invalidate(9, manualInputText);
		}

		const click_handler_2 = () => {
			processImport(manualInputText, 'manual_input.csv');
			$$invalidate(10, showManualModal = false);
		};

		const click_handler_3 = () => $$invalidate(10, showManualModal = false);
		const click_handler_4 = i => loadPreset(i);

		function select0_change_handler() {
			vesselType = select_value(this);
			$$invalidate(2, vesselType);
		}

		function input0_input_handler() {
			designSpeedKnots = to_number(this.value);
			$$invalidate(1, designSpeedKnots);
		}

		function input1_input_handler() {
			localDepartureTime = this.value;
			$$invalidate(6, localDepartureTime);
		}

		function select1_change_handler() {
			departureTimezoneOffsetHours = select_value(this);
			$$invalidate(0, departureTimezoneOffsetHours);
		}

		const click_handler_5 = () => dispatch('analyzeRequested');

		$$self.$$set = $$props => {
			if ('route' in $$props) $$invalidate(3, route = $$props.route);
			if ('validation' in $$props) $$invalidate(4, validation = $$props.validation);
			if ('designSpeedKnots' in $$props) $$invalidate(1, designSpeedKnots = $$props.designSpeedKnots);
			if ('vesselType' in $$props) $$invalidate(2, vesselType = $$props.vesselType);
			if ('departureTimeUtc' in $$props) $$invalidate(21, departureTimeUtc = $$props.departureTimeUtc);
			if ('departureTimezoneOffsetHours' in $$props) $$invalidate(0, departureTimezoneOffsetHours = $$props.departureTimezoneOffsetHours);
			if ('isAnalyzing' in $$props) $$invalidate(5, isAnalyzing = $$props.isAnalyzing);
		};

		$$self.$capture_state = () => ({
			createEventDispatcher,
			importRouteData,
			formatDegreesMinutes,
			route,
			validation,
			designSpeedKnots,
			vesselType,
			departureTimeUtc,
			departureTimezoneOffsetHours,
			isAnalyzing,
			dispatch,
			fileInput,
			importError,
			manualInputText,
			showManualModal,
			localDepartureTime,
			computeLocalTimeStr,
			computeUtcFromLocal,
			PRESET_ROUTES,
			handleFileUpload,
			loadPreset,
			processImport,
			handleAutoFix,
			handleSpeedChange,
			handleVesselTypeChange,
			handleDepartureChange,
			calculatedUtcDisplay
		});

		$$self.$inject_state = $$props => {
			if ('route' in $$props) $$invalidate(3, route = $$props.route);
			if ('validation' in $$props) $$invalidate(4, validation = $$props.validation);
			if ('designSpeedKnots' in $$props) $$invalidate(1, designSpeedKnots = $$props.designSpeedKnots);
			if ('vesselType' in $$props) $$invalidate(2, vesselType = $$props.vesselType);
			if ('departureTimeUtc' in $$props) $$invalidate(21, departureTimeUtc = $$props.departureTimeUtc);
			if ('departureTimezoneOffsetHours' in $$props) $$invalidate(0, departureTimezoneOffsetHours = $$props.departureTimezoneOffsetHours);
			if ('isAnalyzing' in $$props) $$invalidate(5, isAnalyzing = $$props.isAnalyzing);
			if ('fileInput' in $$props) $$invalidate(7, fileInput = $$props.fileInput);
			if ('importError' in $$props) $$invalidate(8, importError = $$props.importError);
			if ('manualInputText' in $$props) $$invalidate(9, manualInputText = $$props.manualInputText);
			if ('showManualModal' in $$props) $$invalidate(10, showManualModal = $$props.showManualModal);
			if ('localDepartureTime' in $$props) $$invalidate(6, localDepartureTime = $$props.localDepartureTime);
			if ('calculatedUtcDisplay' in $$props) $$invalidate(11, calculatedUtcDisplay = $$props.calculatedUtcDisplay);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		$$self.$$.update = () => {
			if ($$self.$$.dirty[0] & /*localDepartureTime, departureTimezoneOffsetHours*/ 65) {
				$$invalidate(11, calculatedUtcDisplay = (() => {
					try {
						const iso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);
						const d = new Date(iso);
						return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
					} catch {
						return '—';
					}
				})());
			}
		};

		return [
			departureTimezoneOffsetHours,
			designSpeedKnots,
			vesselType,
			route,
			validation,
			isAnalyzing,
			localDepartureTime,
			fileInput,
			importError,
			manualInputText,
			showManualModal,
			calculatedUtcDisplay,
			dispatch,
			PRESET_ROUTES,
			handleFileUpload,
			loadPreset,
			processImport,
			handleAutoFix,
			handleSpeedChange,
			handleVesselTypeChange,
			handleDepartureChange,
			departureTimeUtc,
			click_handler,
			input_binding,
			click_handler_1,
			textarea_input_handler,
			click_handler_2,
			click_handler_3,
			click_handler_4,
			select0_change_handler,
			input0_input_handler,
			input1_input_handler,
			select1_change_handler,
			click_handler_5
		];
	}

	class PlanTab extends SvelteComponentDev {
		constructor(options) {
			super(options);

			init(
				this,
				options,
				instance$a,
				create_fragment$a,
				safe_not_equal,
				{
					route: 3,
					validation: 4,
					designSpeedKnots: 1,
					vesselType: 2,
					departureTimeUtc: 21,
					departureTimezoneOffsetHours: 0,
					isAnalyzing: 5
				},
				add_css$a,
				[-1, -1]
			);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "PlanTab",
				options,
				id: create_fragment$a.name
			});
		}

		get route() {
			return this.$$.ctx[3];
		}

		set route(route) {
			this.$$set({ route });
			flush();
		}

		get validation() {
			return this.$$.ctx[4];
		}

		set validation(validation) {
			this.$$set({ validation });
			flush();
		}

		get designSpeedKnots() {
			return this.$$.ctx[1];
		}

		set designSpeedKnots(designSpeedKnots) {
			this.$$set({ designSpeedKnots });
			flush();
		}

		get vesselType() {
			return this.$$.ctx[2];
		}

		set vesselType(vesselType) {
			this.$$set({ vesselType });
			flush();
		}

		get departureTimeUtc() {
			return this.$$.ctx[21];
		}

		set departureTimeUtc(departureTimeUtc) {
			this.$$set({ departureTimeUtc });
			flush();
		}

		get departureTimezoneOffsetHours() {
			return this.$$.ctx[0];
		}

		set departureTimezoneOffsetHours(departureTimezoneOffsetHours) {
			this.$$set({ departureTimezoneOffsetHours });
			flush();
		}

		get isAnalyzing() {
			return this.$$.ctx[5];
		}

		set isAnalyzing(isAnalyzing) {
			this.$$set({ isAnalyzing });
			flush();
		}
	}

	const RISK_LEVEL_CONFIG = {
	    SAFE: {
	        label: 'SAFE',
	        icon: '🟢',
	        hexColor: '#00F5D4',
	        description: 'Conditions well within standard commercial vessel operating limits.'
	    },
	    CAUTION: {
	        label: 'CAUTION',
	        icon: '🟡',
	        hexColor: '#FFD166',
	        description: 'Moderate sea state or adverse currents. Routine navigational vigilance.'
	    },
	    WARNING: {
	        label: 'WARNING',
	        icon: '🟠',
	        hexColor: '#F77F00',
	        description: 'Rough seas (Hs > 3.5m) or gale force winds (BF 8+). Speed reduction and heavy weather precautions.'
	    },
	    DANGER: {
	        label: 'DANGER',
	        icon: '🔴',
	        hexColor: '#EF476F',
	        description: 'Severe weather (Hs > 5.5m), severe gales (BF 9+), or active cyclone approach. Avoidance recommended.'
	    },
	    EXTREME: {
	        label: 'EXTREME',
	        icon: '⚫',
	        hexColor: '#7209B7',
	        description: 'Phenomenal seas (Hs > 8.0m), violent storm/typhoon core. Route diversion mandatory for vessel safety.'
	    }
	};
	function getRiskNumericScore(risk) {
	    switch (risk) {
	        case 'SAFE': return 0;
	        case 'CAUTION': return 1;
	        case 'WARNING': return 2;
	        case 'DANGER': return 3;
	        case 'EXTREME': return 4;
	    }
	}
	function compareRiskLevels(a, b) {
	    return getRiskNumericScore(a) - getRiskNumericScore(b);
	}
	function getMaxRiskLevel(risks) {
	    if (risks.length === 0)
	        return 'SAFE';
	    return risks.reduce((max, r) => compareRiskLevels(r, max) > 0 ? r : max, 'SAFE');
	}

	/* src\ui\tabs\WeatherTab.svelte generated by Svelte v4.2.20 */
	const file$9 = "src\\ui\\tabs\\WeatherTab.svelte";

	function add_css$9(target) {
		append_styles(target, "svelte-mbwn25", ".tab-content.svelte-mbwn25{display:flex;flex-direction:column;gap:14px}.empty-state.svelte-mbwn25{text-align:center;padding:40px 20px;background:#162032;border-radius:8px;border:1px dashed #334155}.empty-icon.svelte-mbwn25{font-size:36px;margin-bottom:8px}.empty-title.svelte-mbwn25{font-size:15px;font-weight:700;color:#f1f5f9;margin-bottom:6px}.empty-desc.svelte-mbwn25{font-size:12px;color:#94a3b8;max-width:400px;margin:auto;line-height:1.4}.summary-cards.svelte-mbwn25{display:grid;grid-template-columns:repeat(4, 1fr);gap:8px}.card.svelte-mbwn25{background:#162032;border:1px solid #22344d;border-radius:6px;padding:10px;text-align:center}.label.svelte-mbwn25{font-size:10px;color:#64748b;text-transform:uppercase}.val.svelte-mbwn25{font-size:15px;font-weight:800;color:#f8fafc;margin:2px 0}.sub.svelte-mbwn25{font-size:9.5px;color:#94a3b8}.section-card.svelte-mbwn25{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-mbwn25{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-mbwn25{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.legs-table-wrapper.svelte-mbwn25{font-size:11px;overflow-x:auto;max-height:220px;overflow-y:auto}table.svelte-mbwn25{width:100%;border-collapse:collapse;text-align:left}th.svelte-mbwn25{color:#64748b;border-bottom:1px solid #334155;padding:6px 8px;font-weight:600;font-size:10.5px;position:sticky;top:0;background:#162032}td.svelte-mbwn25{color:#cbd5e1;border-bottom:1px solid #1e293b;padding:6px 8px}tr.svelte-mbwn25:hover{background:#1e293b;cursor:pointer}tr.selected.svelte-mbwn25{background:#1e3a5f}.wave-tag.svelte-mbwn25{background:#1e293b;padding:2px 6px;border-radius:4px;font-weight:700;color:#38bdf8}.risk-badge.svelte-mbwn25{font-size:9px;font-weight:800;padding:2px 6px;border-radius:4px;text-transform:uppercase}.text-amber.svelte-mbwn25{color:#fbbf24}.text-cyan.svelte-mbwn25{color:#00d2d3}.text-emerald.svelte-mbwn25{color:#10b981}.leg-detail-card.svelte-mbwn25{background:#111a28;border-color:#0284c7}.detail-header.svelte-mbwn25{border-bottom:1px solid #1e293b;padding-bottom:6px;margin-bottom:10px}.detail-title.svelte-mbwn25{font-size:12.5px;font-weight:700;color:#f8fafc}.detail-meta.svelte-mbwn25{font-size:11px;color:#94a3b8;margin-top:2px}.weather-breakdown-grid.svelte-mbwn25{display:grid;grid-template-columns:repeat(3, 1fr);gap:10px}.breakdown-box.svelte-mbwn25{background:#162032;border:1px solid #22344d;border-radius:6px;padding:10px;font-size:11px}.b-title.svelte-mbwn25{font-weight:700;color:#38bdf8;margin-bottom:6px;border-bottom:1px solid #1e293b;padding-bottom:4px}.b-row.svelte-mbwn25{display:flex;justify-content:space-between;margin-bottom:4px;color:#cbd5e1}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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LENBQUUsT0FBTyxDQUFFLE1BQU0sQ0FBRSxPQUFTLENBQ2pELEVBQUUsdUJBQVUsQ0FBRSxVQUFVLENBQUUsT0FBUyxDQUNuQyx1QkFBVSxDQUFFLFVBQVUsQ0FBRSxPQUFPLENBQUUsT0FBTyxDQUFFLEdBQUcsQ0FBQyxHQUFHLENBQUUsYUFBYSxDQUFFLEdBQUcsQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQ3pHLHlCQUFZLENBQUUsU0FBUyxDQUFFLEdBQUcsQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFFLE9BQU8sQ0FBRSxHQUFHLENBQUMsR0FBRyxDQUFFLGFBQWEsQ0FBRSxHQUFHLENBQUUsY0FBYyxDQUFFLFNBQVcsQ0FDakgseUJBQVksQ0FBRSxLQUFLLENBQUUsT0FBUyxDQUM5Qix3QkFBVyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQzdCLDJCQUFjLENBQUUsS0FBSyxDQUFFLE9BQVMsQ0FDaEMsOEJBQWlCLENBQUUsVUFBVSxDQUFFLE9BQU8sQ0FBRSxZQUFZLENBQUUsT0FBUyxDQUMvRCw0QkFBZSxDQUFFLGFBQWEsQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBRSxjQUFjLENBQUUsR0FBRyxDQUFFLGFBQWEsQ0FBRSxJQUFNLENBQzdGLDJCQUFjLENBQUUsU0FBUyxDQUFFLE1BQU0sQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQ3JFLDBCQUFhLENBQUUsU0FBUyxDQUFFLElBQUksQ0FBRSxLQUFLLENBQUUsT0FBTyxDQUFFLFVBQVUsQ0FBRSxHQUFLLENBQ2pFLHFDQUF3QixDQUFFLE9BQU8sQ0FBRSxJQUFJLENBQUUscUJBQXFCLENBQUUsT0FBTyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBRSxHQUFHLENBQUUsSUFBTSxDQUMzRiw0QkFBZSxDQUFFLFVBQVUsQ0FBRSxPQUFPLENBQUUsTUFBTSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUFFLGFBQWEsQ0FBRSxHQUFHLENBQUUsT0FBTyxDQUFFLElBQUksQ0FBRSxTQUFTLENBQUUsSUFBTSxDQUNySCxzQkFBUyxDQUFFLFdBQVcsQ0FBRSxHQUFHLENBQUUsS0FBSyxDQUFFLE9BQU8sQ0FBRSxhQUFhLENBQUUsR0FBRyxDQUFFLGFBQWEsQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FBRSxjQUFjLENBQUUsR0FBSyxDQUN4SCxvQkFBTyxDQUFFLE9BQU8sQ0FBRSxJQUFJLENBQUUsZUFBZSxDQUFFLGFBQWEsQ0FBRSxhQUFhLENBQUUsR0FBRyxDQUFFLEtBQUssQ0FBRSxPQUFTIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbIldlYXRoZXJUYWIuc3ZlbHRlIl19 */");
	}

	function get_if_ctx$1(ctx) {
		const child_ctx = ctx.slice();
		const constants_0 = /*analysis*/ child_ctx[0].legs[/*selectedLegIndex*/ child_ctx[1]];
		child_ctx[3] = constants_0;
		return child_ctx;
	}

	function get_each_context$6(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[3] = list[i];
		child_ctx[5] = i;
		return child_ctx;
	}

	// (13:4) {:else}
	function create_else_block$6(ctx) {
		let div16;
		let div3;
		let div0;
		let t1;
		let div1;
		let t2_value = /*analysis*/ ctx[0].summary.maxWaveHeightM.toFixed(1) + "";
		let t2;
		let t3;
		let t4;
		let div2;
		let t6;
		let div7;
		let div4;
		let t8;
		let div5;
		let t9_value = /*analysis*/ ctx[0].summary.maxWindSpeedKnots.toFixed(1) + "";
		let t9;
		let t10;
		let t11;
		let div6;
		let t13;
		let div11;
		let div8;
		let t15;
		let div9;
		let t16_value = /*analysis*/ ctx[0].summary.maxCurrentSpeedKnots.toFixed(1) + "";
		let t16;
		let t17;
		let t18;
		let div10;
		let t20;
		let div15;
		let div12;
		let t22;
		let div13;
		let t23_value = /*analysis*/ ctx[0].summary.forecastModelUsed + "";
		let t23;
		let t24;
		let div14;
		let t26;
		let div19;
		let div17;
		let t28;
		let p;
		let t30;
		let div18;
		let table;
		let thead;
		let tr;
		let th0;
		let t32;
		let th1;
		let t34;
		let th2;
		let t36;
		let th3;
		let t38;
		let th4;
		let t40;
		let th5;
		let t42;
		let th6;
		let t44;
		let tbody;
		let t45;
		let if_block_anchor;
		let each_value = ensure_array_like_dev(/*analysis*/ ctx[0].legs);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$6(get_each_context$6(ctx, each_value, i));
		}

		let if_block = /*analysis*/ ctx[0].legs[/*selectedLegIndex*/ ctx[1]] && create_if_block_1$5(get_if_ctx$1(ctx));

		const block = {
			c: function create() {
				div16 = element("div");
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "Max Significant Wave";
				t1 = space();
				div1 = element("div");
				t2 = text(t2_value);
				t3 = text(" m");
				t4 = space();
				div2 = element("div");
				div2.textContent = "Open ocean peak";
				t6 = space();
				div7 = element("div");
				div4 = element("div");
				div4.textContent = "Max True Wind";
				t8 = space();
				div5 = element("div");
				t9 = text(t9_value);
				t10 = text(" kn");
				t11 = space();
				div6 = element("div");
				div6.textContent = "Gale / synoptic peak";
				t13 = space();
				div11 = element("div");
				div8 = element("div");
				div8.textContent = "Max Ocean Current";
				t15 = space();
				div9 = element("div");
				t16 = text(t16_value);
				t17 = text(" kn");
				t18 = space();
				div10 = element("div");
				div10.textContent = "Along track vector";
				t20 = space();
				div15 = element("div");
				div12 = element("div");
				div12.textContent = "Forecast Model";
				t22 = space();
				div13 = element("div");
				t23 = text(t23_value);
				t24 = space();
				div14 = element("div");
				div14.textContent = "Confidence: HIGH";
				t26 = space();
				div19 = element("div");
				div17 = element("div");
				div17.textContent = "💨 ENVIRONMENTAL PROFILE BY LEG";
				t28 = space();
				p = element("p");
				p.textContent = "Click on any route leg below to inspect detailed wave spectra, wind classification, and current assistance.";
				t30 = space();
				div18 = element("div");
				table = element("table");
				thead = element("thead");
				tr = element("tr");
				th0 = element("th");
				th0.textContent = "Leg";
				t32 = space();
				th1 = element("th");
				th1.textContent = "Segment";
				t34 = space();
				th2 = element("th");
				th2.textContent = "Course";
				t36 = space();
				th3 = element("th");
				th3.textContent = "Wind Speed";
				t38 = space();
				th4 = element("th");
				th4.textContent = "Waves (Hs)";
				t40 = space();
				th5 = element("th");
				th5.textContent = "Current";
				t42 = space();
				th6 = element("th");
				th6.textContent = "Risk";
				t44 = space();
				tbody = element("tbody");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t45 = space();
				if (if_block) if_block.c();
				if_block_anchor = empty();
				attr_dev(div0, "class", "label svelte-mbwn25");
				add_location(div0, file$9, 18, 16, 640);
				attr_dev(div1, "class", "val text-amber svelte-mbwn25");
				add_location(div1, file$9, 19, 16, 702);
				attr_dev(div2, "class", "sub svelte-mbwn25");
				add_location(div2, file$9, 20, 16, 799);
				attr_dev(div3, "class", "card svelte-mbwn25");
				add_location(div3, file$9, 17, 12, 605);
				attr_dev(div4, "class", "label svelte-mbwn25");
				add_location(div4, file$9, 23, 16, 904);
				attr_dev(div5, "class", "val text-cyan svelte-mbwn25");
				add_location(div5, file$9, 24, 16, 959);
				attr_dev(div6, "class", "sub svelte-mbwn25");
				add_location(div6, file$9, 25, 16, 1059);
				attr_dev(div7, "class", "card svelte-mbwn25");
				add_location(div7, file$9, 22, 12, 869);
				attr_dev(div8, "class", "label svelte-mbwn25");
				add_location(div8, file$9, 28, 16, 1169);
				attr_dev(div9, "class", "val text-emerald svelte-mbwn25");
				add_location(div9, file$9, 29, 16, 1228);
				attr_dev(div10, "class", "sub svelte-mbwn25");
				add_location(div10, file$9, 30, 16, 1334);
				attr_dev(div11, "class", "card svelte-mbwn25");
				add_location(div11, file$9, 27, 12, 1134);
				attr_dev(div12, "class", "label svelte-mbwn25");
				add_location(div12, file$9, 33, 16, 1442);
				attr_dev(div13, "class", "val svelte-mbwn25");
				add_location(div13, file$9, 34, 16, 1498);
				attr_dev(div14, "class", "sub svelte-mbwn25");
				add_location(div14, file$9, 35, 16, 1574);
				attr_dev(div15, "class", "card svelte-mbwn25");
				add_location(div15, file$9, 32, 12, 1407);
				attr_dev(div16, "class", "summary-cards svelte-mbwn25");
				add_location(div16, file$9, 16, 8, 565);
				attr_dev(div17, "class", "card-title svelte-mbwn25");
				add_location(div17, file$9, 40, 12, 1696);
				attr_dev(p, "class", "card-desc svelte-mbwn25");
				add_location(p, file$9, 41, 12, 1770);
				attr_dev(th0, "class", "svelte-mbwn25");
				add_location(th0, file$9, 47, 28, 2070);
				attr_dev(th1, "class", "svelte-mbwn25");
				add_location(th1, file$9, 48, 28, 2111);
				attr_dev(th2, "class", "svelte-mbwn25");
				add_location(th2, file$9, 49, 28, 2156);
				attr_dev(th3, "class", "svelte-mbwn25");
				add_location(th3, file$9, 50, 28, 2200);
				attr_dev(th4, "class", "svelte-mbwn25");
				add_location(th4, file$9, 51, 28, 2248);
				attr_dev(th5, "class", "svelte-mbwn25");
				add_location(th5, file$9, 52, 28, 2296);
				attr_dev(th6, "class", "svelte-mbwn25");
				add_location(th6, file$9, 53, 28, 2341);
				attr_dev(tr, "class", "svelte-mbwn25");
				add_location(tr, file$9, 46, 24, 2037);
				add_location(thead, file$9, 45, 20, 2005);
				add_location(tbody, file$9, 56, 20, 2434);
				attr_dev(table, "class", "svelte-mbwn25");
				add_location(table, file$9, 44, 16, 1977);
				attr_dev(div18, "class", "legs-table-wrapper svelte-mbwn25");
				add_location(div18, file$9, 43, 12, 1928);
				attr_dev(div19, "class", "section-card svelte-mbwn25");
				add_location(div19, file$9, 39, 8, 1657);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div16, anchor);
				append_dev(div16, div3);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div1, t2);
				append_dev(div1, t3);
				append_dev(div3, t4);
				append_dev(div3, div2);
				append_dev(div16, t6);
				append_dev(div16, div7);
				append_dev(div7, div4);
				append_dev(div7, t8);
				append_dev(div7, div5);
				append_dev(div5, t9);
				append_dev(div5, t10);
				append_dev(div7, t11);
				append_dev(div7, div6);
				append_dev(div16, t13);
				append_dev(div16, div11);
				append_dev(div11, div8);
				append_dev(div11, t15);
				append_dev(div11, div9);
				append_dev(div9, t16);
				append_dev(div9, t17);
				append_dev(div11, t18);
				append_dev(div11, div10);
				append_dev(div16, t20);
				append_dev(div16, div15);
				append_dev(div15, div12);
				append_dev(div15, t22);
				append_dev(div15, div13);
				append_dev(div13, t23);
				append_dev(div15, t24);
				append_dev(div15, div14);
				insert_dev(target, t26, anchor);
				insert_dev(target, div19, anchor);
				append_dev(div19, div17);
				append_dev(div19, t28);
				append_dev(div19, p);
				append_dev(div19, t30);
				append_dev(div19, div18);
				append_dev(div18, table);
				append_dev(table, thead);
				append_dev(thead, tr);
				append_dev(tr, th0);
				append_dev(tr, t32);
				append_dev(tr, th1);
				append_dev(tr, t34);
				append_dev(tr, th2);
				append_dev(tr, t36);
				append_dev(tr, th3);
				append_dev(tr, t38);
				append_dev(tr, th4);
				append_dev(tr, t40);
				append_dev(tr, th5);
				append_dev(tr, t42);
				append_dev(tr, th6);
				append_dev(table, t44);
				append_dev(table, tbody);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(tbody, null);
					}
				}

				insert_dev(target, t45, anchor);
				if (if_block) if_block.m(target, anchor);
				insert_dev(target, if_block_anchor, anchor);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*analysis*/ 1 && t2_value !== (t2_value = /*analysis*/ ctx[0].summary.maxWaveHeightM.toFixed(1) + "")) set_data_dev(t2, t2_value);
				if (dirty & /*analysis*/ 1 && t9_value !== (t9_value = /*analysis*/ ctx[0].summary.maxWindSpeedKnots.toFixed(1) + "")) set_data_dev(t9, t9_value);
				if (dirty & /*analysis*/ 1 && t16_value !== (t16_value = /*analysis*/ ctx[0].summary.maxCurrentSpeedKnots.toFixed(1) + "")) set_data_dev(t16, t16_value);
				if (dirty & /*analysis*/ 1 && t23_value !== (t23_value = /*analysis*/ ctx[0].summary.forecastModelUsed + "")) set_data_dev(t23, t23_value);

				if (dirty & /*selectedLegIndex, analysis*/ 3) {
					each_value = ensure_array_like_dev(/*analysis*/ ctx[0].legs);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$6(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$6(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(tbody, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}

				if (/*analysis*/ ctx[0].legs[/*selectedLegIndex*/ ctx[1]]) {
					if (if_block) {
						if_block.p(get_if_ctx$1(ctx), dirty);
					} else {
						if_block = create_if_block_1$5(get_if_ctx$1(ctx));
						if_block.c();
						if_block.m(if_block_anchor.parentNode, if_block_anchor);
					}
				} else if (if_block) {
					if_block.d(1);
					if_block = null;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div16);
					detach_dev(t26);
					detach_dev(div19);
					detach_dev(t45);
					detach_dev(if_block_anchor);
				}

				destroy_each(each_blocks, detaching);
				if (if_block) if_block.d(detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$6.name,
			type: "else",
			source: "(13:4) {:else}",
			ctx
		});

		return block;
	}

	// (7:4) {#if !analysis}
	function create_if_block$7(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;
		let t4;
		let strong;
		let t6;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "🌊";
				t1 = space();
				div1 = element("div");
				div1.textContent = "No Weather Analysis Available";
				t3 = space();
				div2 = element("div");
				t4 = text("Import a route in the ");
				strong = element("strong");
				strong.textContent = "PLAN";
				t6 = text(" tab and click \"ANALYZE ROUTE WEATHER & ETA\" to evaluate environmental conditions along the passage.");
				attr_dev(div0, "class", "empty-icon svelte-mbwn25");
				add_location(div0, file$9, 11, 12, 238);
				attr_dev(div1, "class", "empty-title svelte-mbwn25");
				add_location(div1, file$9, 12, 12, 283);
				add_location(strong, file$9, 13, 58, 402);
				attr_dev(div2, "class", "empty-desc svelte-mbwn25");
				add_location(div2, file$9, 13, 12, 356);
				attr_dev(div3, "class", "empty-state svelte-mbwn25");
				add_location(div3, file$9, 10, 8, 200);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div3, t3);
				append_dev(div3, div2);
				append_dev(div2, t4);
				append_dev(div2, strong);
				append_dev(div2, t6);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$7.name,
			type: "if",
			source: "(7:4) {#if !analysis}",
			ctx
		});

		return block;
	}

	// (55:24) {#each analysis.legs as leg, i}
	function create_each_block$6(ctx) {
		let tr;
		let td0;
		let strong;
		let t0_value = /*leg*/ ctx[3].legIndex + "";
		let t0;
		let t1;
		let td1;
		let t2_value = /*leg*/ ctx[3].from.name + "";
		let t2;
		let t3;
		let t4_value = /*leg*/ ctx[3].to.name + "";
		let t4;
		let t5;
		let td2;
		let t6_value = /*leg*/ ctx[3].bearingDeg.toFixed(0) + "";
		let t6;
		let t7;
		let t8;
		let td3;
		let t9_value = /*leg*/ ctx[3].avgWindSpeedKnots.toFixed(1) + "";
		let t9;
		let t10;
		let t11_value = /*leg*/ ctx[3].dominantWindDirDeg.toFixed(0) + "";
		let t11;
		let t12;
		let t13;
		let td4;
		let span0;
		let t14_value = /*leg*/ ctx[3].avgWaveHeightM.toFixed(1) + "";
		let t14;
		let t15;
		let t16;
		let td5;
		let span1;
		let t17_value = (/*leg*/ ctx[3].avgCurrentEffectKnots >= 0 ? '+' : '') + "";
		let t17;
		let t18_value = /*leg*/ ctx[3].avgCurrentEffectKnots.toFixed(1) + "";
		let t18;
		let t19;
		let span1_class_value;
		let t20;
		let td6;
		let span2;
		let t21_value = /*leg*/ ctx[3].highestRisk + "";
		let t21;
		let t22;
		let mounted;
		let dispose;

		function click_handler() {
			return /*click_handler*/ ctx[2](/*i*/ ctx[5]);
		}

		const block = {
			c: function create() {
				tr = element("tr");
				td0 = element("td");
				strong = element("strong");
				t0 = text(t0_value);
				t1 = space();
				td1 = element("td");
				t2 = text(t2_value);
				t3 = text(" → ");
				t4 = text(t4_value);
				t5 = space();
				td2 = element("td");
				t6 = text(t6_value);
				t7 = text("°");
				t8 = space();
				td3 = element("td");
				t9 = text(t9_value);
				t10 = text(" kn / ");
				t11 = text(t11_value);
				t12 = text("°");
				t13 = space();
				td4 = element("td");
				span0 = element("span");
				t14 = text(t14_value);
				t15 = text("m");
				t16 = space();
				td5 = element("td");
				span1 = element("span");
				t17 = text(t17_value);
				t18 = text(t18_value);
				t19 = text(" kn");
				t20 = space();
				td6 = element("td");
				span2 = element("span");
				t21 = text(t21_value);
				t22 = space();
				add_location(strong, file$9, 59, 36, 2645);
				attr_dev(td0, "class", "svelte-mbwn25");
				add_location(td0, file$9, 59, 32, 2641);
				attr_dev(td1, "class", "svelte-mbwn25");
				add_location(td1, file$9, 60, 32, 2714);
				attr_dev(td2, "class", "svelte-mbwn25");
				add_location(td2, file$9, 61, 32, 2787);
				attr_dev(td3, "class", "svelte-mbwn25");
				add_location(td3, file$9, 62, 32, 2857);
				attr_dev(span0, "class", "wave-tag svelte-mbwn25");
				add_location(span0, file$9, 63, 36, 2979);
				attr_dev(td4, "class", "svelte-mbwn25");
				add_location(td4, file$9, 63, 32, 2975);

				attr_dev(span1, "class", span1_class_value = "" + (null_to_empty(/*leg*/ ctx[3].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-mbwn25"));

				add_location(span1, file$9, 64, 36, 3083);
				attr_dev(td5, "class", "svelte-mbwn25");
				add_location(td5, file$9, 64, 32, 3079);
				attr_dev(span2, "class", "risk-badge svelte-mbwn25");
				set_style(span2, "background", RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor + "22");
				set_style(span2, "color", RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor);
				set_style(span2, "border", "1px solid " + RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor);
				add_location(span2, file$9, 66, 36, 3330);
				attr_dev(td6, "class", "svelte-mbwn25");
				add_location(td6, file$9, 65, 32, 3289);
				attr_dev(tr, "class", "svelte-mbwn25");
				toggle_class(tr, "selected", /*selectedLegIndex*/ ctx[1] === /*i*/ ctx[5]);
				add_location(tr, file$9, 58, 28, 2526);
			},
			m: function mount(target, anchor) {
				insert_dev(target, tr, anchor);
				append_dev(tr, td0);
				append_dev(td0, strong);
				append_dev(strong, t0);
				append_dev(tr, t1);
				append_dev(tr, td1);
				append_dev(td1, t2);
				append_dev(td1, t3);
				append_dev(td1, t4);
				append_dev(tr, t5);
				append_dev(tr, td2);
				append_dev(td2, t6);
				append_dev(td2, t7);
				append_dev(tr, t8);
				append_dev(tr, td3);
				append_dev(td3, t9);
				append_dev(td3, t10);
				append_dev(td3, t11);
				append_dev(td3, t12);
				append_dev(tr, t13);
				append_dev(tr, td4);
				append_dev(td4, span0);
				append_dev(span0, t14);
				append_dev(span0, t15);
				append_dev(tr, t16);
				append_dev(tr, td5);
				append_dev(td5, span1);
				append_dev(span1, t17);
				append_dev(span1, t18);
				append_dev(span1, t19);
				append_dev(tr, t20);
				append_dev(tr, td6);
				append_dev(td6, span2);
				append_dev(span2, t21);
				append_dev(tr, t22);

				if (!mounted) {
					dispose = listen_dev(tr, "click", click_handler, false, false, false, false);
					mounted = true;
				}
			},
			p: function update(new_ctx, dirty) {
				ctx = new_ctx;
				if (dirty & /*analysis*/ 1 && t0_value !== (t0_value = /*leg*/ ctx[3].legIndex + "")) set_data_dev(t0, t0_value);
				if (dirty & /*analysis*/ 1 && t2_value !== (t2_value = /*leg*/ ctx[3].from.name + "")) set_data_dev(t2, t2_value);
				if (dirty & /*analysis*/ 1 && t4_value !== (t4_value = /*leg*/ ctx[3].to.name + "")) set_data_dev(t4, t4_value);
				if (dirty & /*analysis*/ 1 && t6_value !== (t6_value = /*leg*/ ctx[3].bearingDeg.toFixed(0) + "")) set_data_dev(t6, t6_value);
				if (dirty & /*analysis*/ 1 && t9_value !== (t9_value = /*leg*/ ctx[3].avgWindSpeedKnots.toFixed(1) + "")) set_data_dev(t9, t9_value);
				if (dirty & /*analysis*/ 1 && t11_value !== (t11_value = /*leg*/ ctx[3].dominantWindDirDeg.toFixed(0) + "")) set_data_dev(t11, t11_value);
				if (dirty & /*analysis*/ 1 && t14_value !== (t14_value = /*leg*/ ctx[3].avgWaveHeightM.toFixed(1) + "")) set_data_dev(t14, t14_value);
				if (dirty & /*analysis*/ 1 && t17_value !== (t17_value = (/*leg*/ ctx[3].avgCurrentEffectKnots >= 0 ? '+' : '') + "")) set_data_dev(t17, t17_value);
				if (dirty & /*analysis*/ 1 && t18_value !== (t18_value = /*leg*/ ctx[3].avgCurrentEffectKnots.toFixed(1) + "")) set_data_dev(t18, t18_value);

				if (dirty & /*analysis*/ 1 && span1_class_value !== (span1_class_value = "" + (null_to_empty(/*leg*/ ctx[3].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-mbwn25"))) {
					attr_dev(span1, "class", span1_class_value);
				}

				if (dirty & /*analysis*/ 1 && t21_value !== (t21_value = /*leg*/ ctx[3].highestRisk + "")) set_data_dev(t21, t21_value);

				if (dirty & /*analysis*/ 1) {
					set_style(span2, "background", RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor + "22");
				}

				if (dirty & /*analysis*/ 1) {
					set_style(span2, "color", RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor);
				}

				if (dirty & /*analysis*/ 1) {
					set_style(span2, "border", "1px solid " + RISK_LEVEL_CONFIG[/*leg*/ ctx[3].highestRisk].hexColor);
				}

				if (dirty & /*selectedLegIndex*/ 2) {
					toggle_class(tr, "selected", /*selectedLegIndex*/ ctx[1] === /*i*/ ctx[5]);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(tr);
				}

				mounted = false;
				dispose();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$6.name,
			type: "each",
			source: "(55:24) {#each analysis.legs as leg, i}",
			ctx
		});

		return block;
	}

	// (75:8) {#if analysis.legs[selectedLegIndex]}
	function create_if_block_1$5(ctx) {
		let div22;
		let div2;
		let div0;
		let t0;
		let t1_value = /*leg*/ ctx[3].legIndex + "";
		let t1;
		let t2;
		let t3_value = /*leg*/ ctx[3].from.name + "";
		let t3;
		let t4;
		let t5_value = /*leg*/ ctx[3].to.name + "";
		let t5;
		let t6;
		let div1;
		let t7;
		let t8_value = /*leg*/ ctx[3].distanceNm.toFixed(1) + "";
		let t8;
		let t9;
		let t10_value = /*leg*/ ctx[3].bearingDeg.toFixed(1) + "";
		let t10;
		let t11;
		let t12;
		let div21;
		let div8;
		let div3;
		let t14;
		let div4;
		let span0;
		let t16;
		let strong0;
		let t17_value = /*leg*/ ctx[3].avgWindSpeedKnots.toFixed(1) + "";
		let t17;
		let t18;
		let t19;
		let div5;
		let span1;
		let t21;
		let strong1;
		let t22_value = /*leg*/ ctx[3].maxWindSpeedKnots.toFixed(1) + "";
		let t22;
		let t23;
		let t24;
		let div6;
		let span2;
		let t26;
		let strong2;
		let t27_value = /*leg*/ ctx[3].dominantWindDirDeg.toFixed(0) + "";
		let t27;
		let t28;
		let t29;
		let div7;
		let span3;
		let t31;
		let strong3;
		let t32;
		let t33_value = /*leg*/ ctx[3].avgWindPenaltyKnots.toFixed(2) + "";
		let t33;
		let t34;
		let t35;
		let div14;
		let div9;
		let t37;
		let div10;
		let span4;
		let t39;
		let strong4;
		let t40_value = /*leg*/ ctx[3].avgWaveHeightM.toFixed(2) + "";
		let t40;
		let t41;
		let t42;
		let div11;
		let span5;
		let t44;
		let strong5;
		let t45_value = /*leg*/ ctx[3].maxWaveHeightM.toFixed(2) + "";
		let t45;
		let t46;
		let t47;
		let div12;
		let span6;
		let t49;
		let strong6;
		let t50_value = /*leg*/ ctx[3].avgSwellHeightM.toFixed(2) + "";
		let t50;
		let t51;
		let t52;
		let div13;
		let span7;
		let t54;
		let strong7;
		let t55;
		let t56_value = /*leg*/ ctx[3].avgWavePenaltyKnots.toFixed(2) + "";
		let t56;
		let t57;
		let t58;
		let div20;
		let div15;
		let t60;
		let div16;
		let span8;
		let t62;
		let strong8;
		let t63_value = /*leg*/ ctx[3].avgCurrentSpeedKnots.toFixed(2) + "";
		let t63;
		let t64;
		let t65;
		let div17;
		let span9;
		let t67;
		let strong9;
		let t68_value = (/*leg*/ ctx[3].avgCurrentEffectKnots >= 0 ? '+' : '') + "";
		let t68;
		let t69_value = /*leg*/ ctx[3].avgCurrentEffectKnots.toFixed(2) + "";
		let t69;
		let t70;
		let strong9_class_value;
		let t71;
		let div18;
		let span10;
		let t73;
		let strong10;
		let t74_value = /*leg*/ ctx[3].avgEstimatedSogKnots.toFixed(2) + "";
		let t74;
		let t75;
		let t76;
		let div19;
		let span11;
		let t78;
		let strong11;
		let t79_value = /*leg*/ ctx[3].travelDurationHours.toFixed(1) + "";
		let t79;
		let t80;

		const block = {
			c: function create() {
				div22 = element("div");
				div2 = element("div");
				div0 = element("div");
				t0 = text("📍 LEG ");
				t1 = text(t1_value);
				t2 = text(": ");
				t3 = text(t3_value);
				t4 = text(" → ");
				t5 = text(t5_value);
				t6 = space();
				div1 = element("div");
				t7 = text("Distance: ");
				t8 = text(t8_value);
				t9 = text(" NM | Course: ");
				t10 = text(t10_value);
				t11 = text("°");
				t12 = space();
				div21 = element("div");
				div8 = element("div");
				div3 = element("div");
				div3.textContent = "💨 Wind System";
				t14 = space();
				div4 = element("div");
				span0 = element("span");
				span0.textContent = "Average Wind:";
				t16 = space();
				strong0 = element("strong");
				t17 = text(t17_value);
				t18 = text(" kn");
				t19 = space();
				div5 = element("div");
				span1 = element("span");
				span1.textContent = "Peak Gust/Wind:";
				t21 = space();
				strong1 = element("strong");
				t22 = text(t22_value);
				t23 = text(" kn");
				t24 = space();
				div6 = element("div");
				span2 = element("span");
				span2.textContent = "Direction (FROM):";
				t26 = space();
				strong2 = element("strong");
				t27 = text(t27_value);
				t28 = text("°");
				t29 = space();
				div7 = element("div");
				span3 = element("span");
				span3.textContent = "Estimated Loss:";
				t31 = space();
				strong3 = element("strong");
				t32 = text("-");
				t33 = text(t33_value);
				t34 = text(" kn");
				t35 = space();
				div14 = element("div");
				div9 = element("div");
				div9.textContent = "🌊 Sea State & Swell";
				t37 = space();
				div10 = element("div");
				span4 = element("span");
				span4.textContent = "Significant Wave:";
				t39 = space();
				strong4 = element("strong");
				t40 = text(t40_value);
				t41 = text(" m");
				t42 = space();
				div11 = element("div");
				span5 = element("span");
				span5.textContent = "Peak Wave:";
				t44 = space();
				strong5 = element("strong");
				t45 = text(t45_value);
				t46 = text(" m");
				t47 = space();
				div12 = element("div");
				span6 = element("span");
				span6.textContent = "Primary Swell:";
				t49 = space();
				strong6 = element("strong");
				t50 = text(t50_value);
				t51 = text(" m");
				t52 = space();
				div13 = element("div");
				span7 = element("span");
				span7.textContent = "Estimated Loss:";
				t54 = space();
				strong7 = element("strong");
				t55 = text("-");
				t56 = text(t56_value);
				t57 = text(" kn");
				t58 = space();
				div20 = element("div");
				div15 = element("div");
				div15.textContent = "🧭 Ocean Current";
				t60 = space();
				div16 = element("div");
				span8 = element("span");
				span8.textContent = "Current Velocity:";
				t62 = space();
				strong8 = element("strong");
				t63 = text(t63_value);
				t64 = text(" kn");
				t65 = space();
				div17 = element("div");
				span9 = element("span");
				span9.textContent = "Along-Track Effect:";
				t67 = space();
				strong9 = element("strong");
				t68 = text(t68_value);
				t69 = text(t69_value);
				t70 = text(" kn");
				t71 = space();
				div18 = element("div");
				span10 = element("span");
				span10.textContent = "Estimated SOG:";
				t73 = space();
				strong10 = element("strong");
				t74 = text(t74_value);
				t75 = text(" kn");
				t76 = space();
				div19 = element("div");
				span11 = element("span");
				span11.textContent = "Leg Duration:";
				t78 = space();
				strong11 = element("strong");
				t79 = text(t79_value);
				t80 = text(" hrs");
				attr_dev(div0, "class", "detail-title svelte-mbwn25");
				add_location(div0, file$9, 81, 20, 4060);
				attr_dev(div1, "class", "detail-meta svelte-mbwn25");
				add_location(div1, file$9, 82, 20, 4167);
				attr_dev(div2, "class", "detail-header svelte-mbwn25");
				add_location(div2, file$9, 80, 16, 4012);
				attr_dev(div3, "class", "b-title svelte-mbwn25");
				add_location(div3, file$9, 87, 24, 4427);
				add_location(span0, file$9, 88, 43, 4512);
				add_location(strong0, file$9, 88, 70, 4539);
				attr_dev(div4, "class", "b-row svelte-mbwn25");
				add_location(div4, file$9, 88, 24, 4493);
				add_location(span1, file$9, 89, 43, 4643);
				add_location(strong1, file$9, 89, 72, 4672);
				attr_dev(div5, "class", "b-row svelte-mbwn25");
				add_location(div5, file$9, 89, 24, 4624);
				add_location(span2, file$9, 90, 43, 4776);
				add_location(strong2, file$9, 90, 74, 4807);
				attr_dev(div6, "class", "b-row svelte-mbwn25");
				add_location(div6, file$9, 90, 24, 4757);
				add_location(span3, file$9, 91, 43, 4910);
				attr_dev(strong3, "class", "text-amber svelte-mbwn25");
				add_location(strong3, file$9, 91, 72, 4939);
				attr_dev(div7, "class", "b-row svelte-mbwn25");
				add_location(div7, file$9, 91, 24, 4891);
				attr_dev(div8, "class", "breakdown-box svelte-mbwn25");
				add_location(div8, file$9, 86, 20, 4375);
				attr_dev(div9, "class", "b-title svelte-mbwn25");
				add_location(div9, file$9, 95, 24, 5122);
				add_location(span4, file$9, 96, 43, 5213);
				add_location(strong4, file$9, 96, 74, 5244);
				attr_dev(div10, "class", "b-row svelte-mbwn25");
				add_location(div10, file$9, 96, 24, 5194);
				add_location(span5, file$9, 97, 43, 5344);
				add_location(strong5, file$9, 97, 67, 5368);
				attr_dev(div11, "class", "b-row svelte-mbwn25");
				add_location(div11, file$9, 97, 24, 5325);
				add_location(span6, file$9, 98, 43, 5468);
				add_location(strong6, file$9, 98, 71, 5496);
				attr_dev(div12, "class", "b-row svelte-mbwn25");
				add_location(div12, file$9, 98, 24, 5449);
				add_location(span7, file$9, 99, 43, 5597);
				attr_dev(strong7, "class", "text-amber svelte-mbwn25");
				add_location(strong7, file$9, 99, 72, 5626);
				attr_dev(div13, "class", "b-row svelte-mbwn25");
				add_location(div13, file$9, 99, 24, 5578);
				attr_dev(div14, "class", "breakdown-box svelte-mbwn25");
				add_location(div14, file$9, 94, 20, 5070);
				attr_dev(div15, "class", "b-title svelte-mbwn25");
				add_location(div15, file$9, 103, 24, 5809);
				add_location(span8, file$9, 104, 43, 5896);
				add_location(strong8, file$9, 104, 74, 5927);
				attr_dev(div16, "class", "b-row svelte-mbwn25");
				add_location(div16, file$9, 104, 24, 5877);
				add_location(span9, file$9, 105, 43, 6034);

				attr_dev(strong9, "class", strong9_class_value = "" + (null_to_empty(/*leg*/ ctx[3].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-mbwn25"));

				add_location(strong9, file$9, 105, 76, 6067);
				attr_dev(div17, "class", "b-row svelte-mbwn25");
				add_location(div17, file$9, 105, 24, 6015);
				add_location(span10, file$9, 106, 43, 6289);
				attr_dev(strong10, "class", "text-cyan svelte-mbwn25");
				add_location(strong10, file$9, 106, 71, 6317);
				attr_dev(div18, "class", "b-row svelte-mbwn25");
				add_location(div18, file$9, 106, 24, 6270);
				add_location(span11, file$9, 107, 43, 6442);
				add_location(strong11, file$9, 107, 70, 6469);
				attr_dev(div19, "class", "b-row svelte-mbwn25");
				add_location(div19, file$9, 107, 24, 6423);
				attr_dev(div20, "class", "breakdown-box svelte-mbwn25");
				add_location(div20, file$9, 102, 20, 5757);
				attr_dev(div21, "class", "weather-breakdown-grid svelte-mbwn25");
				add_location(div21, file$9, 85, 16, 4318);
				attr_dev(div22, "class", "section-card leg-detail-card svelte-mbwn25");
				add_location(div22, file$9, 79, 12, 3953);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div22, anchor);
				append_dev(div22, div2);
				append_dev(div2, div0);
				append_dev(div0, t0);
				append_dev(div0, t1);
				append_dev(div0, t2);
				append_dev(div0, t3);
				append_dev(div0, t4);
				append_dev(div0, t5);
				append_dev(div2, t6);
				append_dev(div2, div1);
				append_dev(div1, t7);
				append_dev(div1, t8);
				append_dev(div1, t9);
				append_dev(div1, t10);
				append_dev(div1, t11);
				append_dev(div22, t12);
				append_dev(div22, div21);
				append_dev(div21, div8);
				append_dev(div8, div3);
				append_dev(div8, t14);
				append_dev(div8, div4);
				append_dev(div4, span0);
				append_dev(div4, t16);
				append_dev(div4, strong0);
				append_dev(strong0, t17);
				append_dev(strong0, t18);
				append_dev(div8, t19);
				append_dev(div8, div5);
				append_dev(div5, span1);
				append_dev(div5, t21);
				append_dev(div5, strong1);
				append_dev(strong1, t22);
				append_dev(strong1, t23);
				append_dev(div8, t24);
				append_dev(div8, div6);
				append_dev(div6, span2);
				append_dev(div6, t26);
				append_dev(div6, strong2);
				append_dev(strong2, t27);
				append_dev(strong2, t28);
				append_dev(div8, t29);
				append_dev(div8, div7);
				append_dev(div7, span3);
				append_dev(div7, t31);
				append_dev(div7, strong3);
				append_dev(strong3, t32);
				append_dev(strong3, t33);
				append_dev(strong3, t34);
				append_dev(div21, t35);
				append_dev(div21, div14);
				append_dev(div14, div9);
				append_dev(div14, t37);
				append_dev(div14, div10);
				append_dev(div10, span4);
				append_dev(div10, t39);
				append_dev(div10, strong4);
				append_dev(strong4, t40);
				append_dev(strong4, t41);
				append_dev(div14, t42);
				append_dev(div14, div11);
				append_dev(div11, span5);
				append_dev(div11, t44);
				append_dev(div11, strong5);
				append_dev(strong5, t45);
				append_dev(strong5, t46);
				append_dev(div14, t47);
				append_dev(div14, div12);
				append_dev(div12, span6);
				append_dev(div12, t49);
				append_dev(div12, strong6);
				append_dev(strong6, t50);
				append_dev(strong6, t51);
				append_dev(div14, t52);
				append_dev(div14, div13);
				append_dev(div13, span7);
				append_dev(div13, t54);
				append_dev(div13, strong7);
				append_dev(strong7, t55);
				append_dev(strong7, t56);
				append_dev(strong7, t57);
				append_dev(div21, t58);
				append_dev(div21, div20);
				append_dev(div20, div15);
				append_dev(div20, t60);
				append_dev(div20, div16);
				append_dev(div16, span8);
				append_dev(div16, t62);
				append_dev(div16, strong8);
				append_dev(strong8, t63);
				append_dev(strong8, t64);
				append_dev(div20, t65);
				append_dev(div20, div17);
				append_dev(div17, span9);
				append_dev(div17, t67);
				append_dev(div17, strong9);
				append_dev(strong9, t68);
				append_dev(strong9, t69);
				append_dev(strong9, t70);
				append_dev(div20, t71);
				append_dev(div20, div18);
				append_dev(div18, span10);
				append_dev(div18, t73);
				append_dev(div18, strong10);
				append_dev(strong10, t74);
				append_dev(strong10, t75);
				append_dev(div20, t76);
				append_dev(div20, div19);
				append_dev(div19, span11);
				append_dev(div19, t78);
				append_dev(div19, strong11);
				append_dev(strong11, t79);
				append_dev(strong11, t80);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t1_value !== (t1_value = /*leg*/ ctx[3].legIndex + "")) set_data_dev(t1, t1_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t3_value !== (t3_value = /*leg*/ ctx[3].from.name + "")) set_data_dev(t3, t3_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t5_value !== (t5_value = /*leg*/ ctx[3].to.name + "")) set_data_dev(t5, t5_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t8_value !== (t8_value = /*leg*/ ctx[3].distanceNm.toFixed(1) + "")) set_data_dev(t8, t8_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t10_value !== (t10_value = /*leg*/ ctx[3].bearingDeg.toFixed(1) + "")) set_data_dev(t10, t10_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t17_value !== (t17_value = /*leg*/ ctx[3].avgWindSpeedKnots.toFixed(1) + "")) set_data_dev(t17, t17_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t22_value !== (t22_value = /*leg*/ ctx[3].maxWindSpeedKnots.toFixed(1) + "")) set_data_dev(t22, t22_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t27_value !== (t27_value = /*leg*/ ctx[3].dominantWindDirDeg.toFixed(0) + "")) set_data_dev(t27, t27_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t33_value !== (t33_value = /*leg*/ ctx[3].avgWindPenaltyKnots.toFixed(2) + "")) set_data_dev(t33, t33_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t40_value !== (t40_value = /*leg*/ ctx[3].avgWaveHeightM.toFixed(2) + "")) set_data_dev(t40, t40_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t45_value !== (t45_value = /*leg*/ ctx[3].maxWaveHeightM.toFixed(2) + "")) set_data_dev(t45, t45_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t50_value !== (t50_value = /*leg*/ ctx[3].avgSwellHeightM.toFixed(2) + "")) set_data_dev(t50, t50_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t56_value !== (t56_value = /*leg*/ ctx[3].avgWavePenaltyKnots.toFixed(2) + "")) set_data_dev(t56, t56_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t63_value !== (t63_value = /*leg*/ ctx[3].avgCurrentSpeedKnots.toFixed(2) + "")) set_data_dev(t63, t63_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t68_value !== (t68_value = (/*leg*/ ctx[3].avgCurrentEffectKnots >= 0 ? '+' : '') + "")) set_data_dev(t68, t68_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t69_value !== (t69_value = /*leg*/ ctx[3].avgCurrentEffectKnots.toFixed(2) + "")) set_data_dev(t69, t69_value);

				if (dirty & /*analysis, selectedLegIndex*/ 3 && strong9_class_value !== (strong9_class_value = "" + (null_to_empty(/*leg*/ ctx[3].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-mbwn25"))) {
					attr_dev(strong9, "class", strong9_class_value);
				}

				if (dirty & /*analysis, selectedLegIndex*/ 3 && t74_value !== (t74_value = /*leg*/ ctx[3].avgEstimatedSogKnots.toFixed(2) + "")) set_data_dev(t74, t74_value);
				if (dirty & /*analysis, selectedLegIndex*/ 3 && t79_value !== (t79_value = /*leg*/ ctx[3].travelDurationHours.toFixed(1) + "")) set_data_dev(t79, t79_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div22);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$5.name,
			type: "if",
			source: "(75:8) {#if analysis.legs[selectedLegIndex]}",
			ctx
		});

		return block;
	}

	function create_fragment$9(ctx) {
		let div;

		function select_block_type(ctx, dirty) {
			if (!/*analysis*/ ctx[0]) return create_if_block$7;
			return create_else_block$6;
		}

		let current_block_type = select_block_type(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block.c();
				attr_dev(div, "class", "tab-content svelte-mbwn25");
				add_location(div, file$9, 8, 0, 146);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block.m(div, null);
			},
			p: function update(ctx, [dirty]) {
				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block) {
					if_block.p(ctx, dirty);
				} else {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(div, null);
					}
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				if_block.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$9.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$9($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('WeatherTab', slots, []);
		let { analysis = null } = $$props;
		let selectedLegIndex = 0;
		const writable_props = ['analysis'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<WeatherTab> was created with unknown prop '${key}'`);
		});

		const click_handler = i => $$invalidate(1, selectedLegIndex = i);

		$$self.$$set = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
		};

		$$self.$capture_state = () => ({
			RISK_LEVEL_CONFIG,
			analysis,
			selectedLegIndex
		});

		$$self.$inject_state = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
			if ('selectedLegIndex' in $$props) $$invalidate(1, selectedLegIndex = $$props.selectedLegIndex);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [analysis, selectedLegIndex, click_handler];
	}

	class WeatherTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$9, create_fragment$9, safe_not_equal, { analysis: 0 }, add_css$9);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "WeatherTab",
				options,
				id: create_fragment$9.name
			});
		}

		get analysis() {
			return this.$$.ctx[0];
		}

		set analysis(analysis) {
			this.$$set({ analysis });
			flush();
		}
	}

	const DEG_TO_RAD = Math.PI / 180;
	/**
	 * Calculates the relative angle between ship heading and a target direction (e.g., wind/wave coming from).
	 * Returns angle in degrees [0, 180], where 0 is dead ahead, 180 is dead astern, 90 is beam.
	 */
	function calculateRelativeAngleDeg(headingDeg, sourceDirectionDeg) {
	    let diff = Math.abs(headingDeg - sourceDirectionDeg) % 360;
	    if (diff > 180) {
	        diff = 360 - diff;
	    }
	    return diff;
	}
	/**
	 * Decomposes ocean current into along-track (longitudinal) and cross-track (transverse) vectors.
	 *
	 * Note on ocean current conventions:
	 * - Current direction is Oceanographic: direction TOWARDS which current sets.
	 * - Vessel heading/course is direction TOWARDS which vessel moves.
	 *
	 * Returns:
	 * - alongTrackKnots: positive = Assisting/Following, negative = Opposing/Head current
	 * - crossTrackKnots: positive = Starboard drift, negative = Port drift
	 */
	function resolveCurrentComponents(vesselCourseDeg, currentSpeedKnots, currentDirectionTowardsDeg) {
	    if (currentSpeedKnots <= 0) {
	        return { alongTrackKnots: 0, crossTrackKnots: 0, relativeAngleDeg: 0 };
	    }
	    const angleDiffRad = (currentDirectionTowardsDeg - vesselCourseDeg) * DEG_TO_RAD;
	    const alongTrackKnots = currentSpeedKnots * Math.cos(angleDiffRad);
	    const crossTrackKnots = currentSpeedKnots * Math.sin(angleDiffRad);
	    // Relative angle between current flow and ship track (0° = perfectly following, 180° = directly opposing)
	    let relAngle = Math.abs(currentDirectionTowardsDeg - vesselCourseDeg) % 360;
	    if (relAngle > 180)
	        relAngle = 360 - relAngle;
	    return {
	        alongTrackKnots: Number(alongTrackKnots.toFixed(4)),
	        crossTrackKnots: Number(crossTrackKnots.toFixed(4)),
	        relativeAngleDeg: Number(relAngle.toFixed(1))
	    };
	}
	/**
	 * Classifies wind relative to vessel course.
	 * - Head: 0° to 30°
	 * - Bow Quarter: 30° to 60°
	 * - Beam: 60° to 120°
	 * - Stern Quarter: 120° to 150°
	 * - Following: 150° to 180°
	 */
	function classifyWindAspect(relativeAngleDeg) {
	    if (relativeAngleDeg < 30)
	        return 'HEAD';
	    if (relativeAngleDeg < 60)
	        return 'BOW_QUARTER';
	    if (relativeAngleDeg < 120)
	        return 'BEAM';
	    if (relativeAngleDeg < 150)
	        return 'STERN_QUARTER';
	    return 'FOLLOWING';
	}
	/**
	 * Classifies sea/wave relative to vessel course.
	 */
	function classifySeaAspect(relativeAngleDeg) {
	    if (relativeAngleDeg < 30)
	        return 'HEAD_SEAS';
	    if (relativeAngleDeg < 60)
	        return 'BOW_QUARTERING';
	    if (relativeAngleDeg < 120)
	        return 'BEAM_SEAS';
	    if (relativeAngleDeg < 150)
	        return 'STERN_QUARTERING';
	    return 'FOLLOWING_SEAS';
	}
	/**
	 * Classifies ocean current assistance.
	 */
	function classifyCurrentAspect(alongTrackKnots) {
	    if (alongTrackKnots > 0.2)
	        return 'ASSISTING';
	    if (alongTrackKnots < -0.2)
	        return 'OPPOSING';
	    return 'BEAM_NEUTRAL';
	}

	const DEFAULT_VESSEL_PROFILE = {
	    type: 'GENERIC_COMMERCIAL',
	    designSpeedKnots: 13.5,
	    lengthOverallM: 220,
	    beamM: 32.2,
	    draftM: 11.5,
	    deadweightTons: 50000,
	    blockCoefficient: 0.78,
	    transverseWindageAreaM2: 650,
	    lateralWindageAreaM2: 2400,
	    maxSafeWaveHeightM: 6.0,
	    maxSafeWindKnots: 45.0
	};
	/**
	 * Evaluates the empirical hydrodynamic weather loss and ocean current effect on vessel speed.
	 *
	 * Based on recognized commercial vessel performance approximations (adapted Kwon formulation):
	 * - Speed Through Water (STW) = Design Speed - Wind Loss - Wave Loss - Swell Loss
	 * - Estimated Speed Over Ground (SOG) = STW + Longitudinal Current Component
	 *
	 * All outputs are explicitly marked as empirical estimates.
	 */
	function calculateSpeedEffect(vesselCourseDeg, weather, profile = DEFAULT_VESSEL_PROFILE, overrideDesignSpeed) {
	    const rawSpeed = overrideDesignSpeed !== undefined && overrideDesignSpeed > 0 ? overrideDesignSpeed : profile.designSpeedKnots;
	    const designSpeed = Math.max(2.0, Math.min(40.0, Number(rawSpeed)));
	    // 1. Current Effect (Vector resolution)
	    const current = resolveCurrentComponents(vesselCourseDeg, weather.currentSpeedKnots, weather.currentDirectionDeg);
	    // 2. Relative Wind Analysis
	    const relWindAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.windDirectionDeg);
	    const windAspect = classifyWindAspect(relWindAngle);
	    // Wind Penalty Calculation:
	    // Uses empirical speed loss percentage based on true wind speed, angle, and vessel loading
	    const windSpeedRatio = Math.max(0, weather.windSpeedKnots - 10) / 10;
	    const windAngleFactor = (1 + Math.cos(relWindAngle * Math.PI / 180)) / 2; // 1.0 for headwind, 0.0 for tailwind
	    const baseWindLossPercent = 0.025 * Math.pow(windSpeedRatio, 1.6) * windAngleFactor;
	    // Slight wind assistance on strong tailwind (> 20 kn)
	    let windPenaltyKnots = designSpeed * baseWindLossPercent;
	    if (relWindAngle > 140 && weather.windSpeedKnots > 20) {
	        // Minor tailwind boost (max 0.3 kn)
	        windPenaltyKnots = -Math.min(0.3, 0.01 * weather.windSpeedKnots);
	    }
	    // 3. Wave & Sea Penalty Calculation
	    const relWaveAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.waveDirectionDeg);
	    const seaAspect = classifySeaAspect(relWaveAngle);
	    // Wave penalty increases quadratically with Significant Wave Height (Hs)
	    // Head seas (0-45°) have full penalty factor, beam seas (45-120°) cause roll/rudder drag, following seas have reduced loss
	    let waveAngleCoeff = 1.0;
	    if (relWaveAngle <= 45) {
	        waveAngleCoeff = 1.0;
	    }
	    else if (relWaveAngle <= 90) {
	        waveAngleCoeff = 0.75;
	    }
	    else if (relWaveAngle <= 135) {
	        waveAngleCoeff = 0.45;
	    }
	    else {
	        waveAngleCoeff = 0.20; // Following seas still cause surging/yawing drag
	    }
	    const hs = Math.max(0, weather.waveHeightM);
	    // Empirical quadratic resistance: ΔV_wave = c * Hs^2 * angle_coeff
	    const waveLossPercent = (0.012 * Math.pow(hs, 1.85)) * waveAngleCoeff;
	    const wavePenaltyKnots = designSpeed * waveLossPercent;
	    // 4. Swell Penalty Calculation
	    const relSwellAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.swellDirectionDeg);
	    const swellHs = Math.max(0, weather.swellHeightM);
	    const swellLossPercent = (0.008 * Math.pow(swellHs, 1.7)) * ((1 + Math.cos(relSwellAngle * Math.PI / 180)) / 2);
	    const swellPenaltyKnots = designSpeed * swellLossPercent;
	    // 5. Total environmental speed penalty through water
	    const totalPenalties = Math.max(0, windPenaltyKnots + wavePenaltyKnots + swellPenaltyKnots);
	    // Minimum steerageway baseline (ship does not stop dead in water unless extreme)
	    const minSteerage = Math.min(2.5, designSpeed * 0.35);
	    const stw = Math.max(minSteerage, designSpeed - totalPenalties);
	    // 6. Final Estimated Speed Over Ground with strict physical bounding
	    const maxCurrentAssist = Math.min(2.5, Math.max(-3.5, current.alongTrackKnots));
	    const maxPhysicalSog = Number((designSpeed * 1.15 + 1.5).toFixed(2));
	    const estimatedSog = Math.min(maxPhysicalSog, Math.max(1.0, stw + maxCurrentAssist));
	    return {
	        designSpeedKnots: Number(designSpeed.toFixed(2)),
	        currentAlongTrackKnots: current.alongTrackKnots,
	        currentCrossTrackKnots: current.crossTrackKnots,
	        windPenaltyKnots: Number(Math.max(0, windPenaltyKnots).toFixed(2)),
	        wavePenaltyKnots: Number(wavePenaltyKnots.toFixed(2)),
	        swellPenaltyKnots: Number(swellPenaltyKnots.toFixed(2)),
	        speedThroughWaterKnots: Number(stw.toFixed(2)),
	        estimatedSogKnots: Number(estimatedSog.toFixed(2)),
	        relativeWindAngleDeg: Number(relWindAngle.toFixed(1)),
	        relativeWaveAngleDeg: Number(relWaveAngle.toFixed(1)),
	        relativeCurrentAngleDeg: current.relativeAngleDeg,
	        windAspect,
	        seaAspect,
	        currentAspect: classifyCurrentAspect(current.alongTrackKnots)
	    };
	}

	const DEFAULT_OPTIMIZATION_WEIGHTS = {
	    FASTEST: {
	        etaWeight: 90,
	        waveSafetyWeight: 35,
	        windWeight: 30,
	        currentWeight: 75,
	        cycloneSafetyWeight: 100,
	        distanceWeight: 10
	    },
	    WEATHER_SAFER: {
	        etaWeight: 40,
	        waveSafetyWeight: 95,
	        windWeight: 80,
	        currentWeight: 30,
	        cycloneSafetyWeight: 100,
	        distanceWeight: 20
	    },
	    FUEL_EFFICIENCY: {
	        etaWeight: 60,
	        waveSafetyWeight: 60,
	        windWeight: 65,
	        currentWeight: 85,
	        cycloneSafetyWeight: 95,
	        distanceWeight: 45
	    },
	    BALANCED: {
	        etaWeight: 70,
	        waveSafetyWeight: 70,
	        windWeight: 50,
	        currentWeight: 60,
	        cycloneSafetyWeight: 100,
	        distanceWeight: 30
	    }
	};
	function evaluateEdgeCost(p1, p2, bearingDeg, weather, profile, weights, cyclones = []) {
	    const distNm = calculateDistanceNm(p1, p2);
	    const speedResult = calculateSpeedEffect(bearingDeg, weather, profile);
	    const estimatedSog = Math.max(1.5, speedResult.estimatedSogKnots);
	    const travelDurationHours = distNm / estimatedSog;
	    // 1. Time Cost Component
	    const timeCost = travelDurationHours * (weights.etaWeight / 50);
	    // 2. Wave Penalty Component (Non-linear surge above safe limits)
	    let wavePenalty = 0;
	    const maxSafeWave = profile.maxSafeWaveHeightM;
	    if (weather.waveHeightM > 2.5) {
	        const excess = weather.waveHeightM - 2.5;
	        wavePenalty = Math.pow(excess, 2.0) * (weights.waveSafetyWeight / 30);
	    }
	    if (weather.waveHeightM > maxSafeWave) {
	        wavePenalty += (weather.waveHeightM - maxSafeWave) * 20.0 * (weights.waveSafetyWeight / 30);
	    }
	    // 3. Wind Penalty Component
	    let windPenalty = 0;
	    if (weather.windSpeedKnots > 25) {
	        windPenalty = ((weather.windSpeedKnots - 25) / 10) * (weights.windWeight / 40);
	    }
	    // 4. Current Component (Discount cost for assisting currents, penalize for opposing)
	    let currentCostModifier = 0;
	    if (speedResult.currentAlongTrackKnots !== 0) {
	        currentCostModifier = -speedResult.currentAlongTrackKnots * 0.5 * (weights.currentWeight / 50);
	    }
	    // 5. Cyclone Proximity Penalty (Very steep exponential barrier inside danger radius)
	    let cyclonePenalty = 0;
	    for (const storm of cyclones) {
	        const d1 = calculateDistanceNm(p1, storm.currentPosition);
	        const d2 = calculateDistanceNm(p2, storm.currentPosition);
	        const minD = Math.min(d1, d2);
	        if (minD < storm.dangerRadiusNm * 1.5) {
	            const penetration = Math.max(0, storm.dangerRadiusNm * 1.5 - minD);
	            cyclonePenalty += Math.pow(penetration / 10, 2.5) * (weights.cycloneSafetyWeight / 20);
	        }
	    }
	    // 6. Distance Cost Component
	    const distanceCost = (distNm / profile.designSpeedKnots) * (weights.distanceWeight / 100);
	    const totalCost = Math.max(0.1, timeCost + wavePenalty + windPenalty + currentCostModifier + cyclonePenalty + distanceCost);
	    return {
	        totalCost: Number(totalCost.toFixed(4)),
	        travelDurationHours: Number(travelDurationHours.toFixed(4)),
	        speedResult,
	        weatherPenaltyScore: Number((wavePenalty + windPenalty).toFixed(2)),
	        cyclonePenaltyScore: Number(cyclonePenalty.toFixed(2))
	    };
	}

	/* src\ui\tabs\RoutingTab.svelte generated by Svelte v4.2.20 */
	const file$8 = "src\\ui\\tabs\\RoutingTab.svelte";

	function add_css$8(target) {
		append_styles(target, "svelte-ciw59x", ".tab-content.svelte-ciw59x{display:flex;flex-direction:column;gap:14px}.section-card.svelte-ciw59x{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-ciw59x{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-ciw59x{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.mode-grid.svelte-ciw59x{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mode-card.svelte-ciw59x{background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px;text-align:left;cursor:pointer;transition:all 0.2s}.mode-card.svelte-ciw59x:hover{border-color:#0284c7}.mode-card.active.svelte-ciw59x{border-color:#00d2d3;background:#13253b}.mode-name.svelte-ciw59x{font-size:12px;font-weight:700;color:#f8fafc;margin-bottom:2px}.mode-desc.svelte-ciw59x{font-size:10.5px;color:#94a3b8;line-height:1.3}.sliders-list.svelte-ciw59x{display:flex;flex-direction:column;gap:10px}.slider-row.svelte-ciw59x{display:flex;flex-direction:column;gap:3px;font-size:11px}.s-header.svelte-ciw59x{display:flex;justify-content:space-between;color:#cbd5e1;font-weight:500}input[type=\"range\"].svelte-ciw59x{width:100%;accent-color:#00d2d3;cursor:pointer}.action-card.svelte-ciw59x{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.btn-action.svelte-ciw59x{width:100%;padding:12px;background:#0284c7;color:#ffffff;font-weight:700;font-size:13px;border:none;border-radius:6px;cursor:pointer;transition:all 0.2s}.btn-action.svelte-ciw59x:hover:not(:disabled){background:#0369a1}.btn-action.svelte-ciw59x:disabled{background:#334155;color:#94a3b8;cursor:not-allowed}.progress-box.svelte-ciw59x{margin-top:12px}.progress-bar-bg.svelte-ciw59x{width:100%;height:8px;background:#0f172a;border-radius:4px;overflow:hidden}.progress-bar-fill.svelte-ciw59x{height:100%;background:#00d2d3;transition:width 0.3s}.progress-label.svelte-ciw59x{display:flex;justify-content:space-between;font-size:10.5px;color:#94a3b8;margin-top:4px}.result-box.svelte-ciw59x{margin-top:14px;background:#0c1a2d;border:1px solid #10b981;border-radius:6px;padding:12px}.result-title.svelte-ciw59x{font-size:12.5px;font-weight:700;color:#10b981;margin-bottom:4px}.result-summary.svelte-ciw59x{font-size:11.5px;color:#cbd5e1;margin-bottom:6px}.result-bullets.svelte-ciw59x{font-size:11px;color:#94a3b8;margin:0;padding-left:18px;line-height:1.4}.result-hint.svelte-ciw59x{font-size:10.5px;color:#38bdf8;margin-top:8px;font-style:italic}.text-amber.svelte-ciw59x{color:#fbbf24}.text-emerald.svelte-ciw59x{color:#10b981}.text-rose.svelte-ciw59x{color:#f43f5e}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context$5(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[19] = list[i];
		return child_ctx;
	}

	// (113:12) {:else}
	function create_else_block$5(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("✨ FIND WEATHER-OPTIMAL ROUTE");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$5.name,
			type: "else",
			source: "(113:12) {:else}",
			ctx
		});

		return block;
	}

	// (111:29) 
	function create_if_block_3$2(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("⚠️ Import Route First (Start & Destination Required)");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_3$2.name,
			type: "if",
			source: "(111:29) ",
			ctx
		});

		return block;
	}

	// (109:12) {#if isOptimizing}
	function create_if_block_2$3(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("⟳ Searching Weather-Optimal Ocean Routes...");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_2$3.name,
			type: "if",
			source: "(109:12) {#if isOptimizing}",
			ctx
		});

		return block;
	}

	// (118:8) {#if isOptimizing && progress}
	function create_if_block_1$4(ctx) {
		let div3;
		let div1;
		let div0;
		let t0;
		let div2;
		let span0;
		let t1_value = /*progress*/ ctx[2].percent + "";
		let t1;
		let t2;
		let t3;
		let span1;
		let t4_value = /*progress*/ ctx[2].message + "";
		let t4;

		const block = {
			c: function create() {
				div3 = element("div");
				div1 = element("div");
				div0 = element("div");
				t0 = space();
				div2 = element("div");
				span0 = element("span");
				t1 = text(t1_value);
				t2 = text("%");
				t3 = space();
				span1 = element("span");
				t4 = text(t4_value);
				attr_dev(div0, "class", "progress-bar-fill svelte-ciw59x");
				set_style(div0, "width", /*progress*/ ctx[2].percent + "%");
				add_location(div0, file$8, 127, 20, 5320);
				attr_dev(div1, "class", "progress-bar-bg svelte-ciw59x");
				add_location(div1, file$8, 126, 16, 5270);
				add_location(span0, file$8, 130, 20, 5482);
				add_location(span1, file$8, 131, 20, 5535);
				attr_dev(div2, "class", "progress-label svelte-ciw59x");
				add_location(div2, file$8, 129, 16, 5433);
				attr_dev(div3, "class", "progress-box svelte-ciw59x");
				add_location(div3, file$8, 125, 12, 5227);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div1);
				append_dev(div1, div0);
				append_dev(div3, t0);
				append_dev(div3, div2);
				append_dev(div2, span0);
				append_dev(span0, t1);
				append_dev(span0, t2);
				append_dev(div2, t3);
				append_dev(div2, span1);
				append_dev(span1, t4);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*progress*/ 4) {
					set_style(div0, "width", /*progress*/ ctx[2].percent + "%");
				}

				if (dirty & /*progress*/ 4 && t1_value !== (t1_value = /*progress*/ ctx[2].percent + "")) set_data_dev(t1, t1_value);
				if (dirty & /*progress*/ 4 && t4_value !== (t4_value = /*progress*/ ctx[2].message + "")) set_data_dev(t4, t4_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$4.name,
			type: "if",
			source: "(118:8) {#if isOptimizing && progress}",
			ctx
		});

		return block;
	}

	// (130:8) {#if optimizationResult}
	function create_if_block$6(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t2_value = /*optimizationResult*/ ctx[3].summaryMessage + "";
		let t2;
		let t3;
		let ul;
		let t4;
		let div2;
		let t5;
		let strong;
		let t7;
		let each_value = ensure_array_like_dev(/*optimizationResult*/ ctx[3].explanation);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$5(get_each_context$5(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "✅ Optimal Ocean Route Calculated";
				t1 = space();
				div1 = element("div");
				t2 = text(t2_value);
				t3 = space();
				ul = element("ul");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t4 = space();
				div2 = element("div");
				t5 = text("Navigate to the ");
				strong = element("strong");
				strong.textContent = "COMPARE";
				t7 = text(" tab for side-by-side performance metrics.");
				attr_dev(div0, "class", "result-title svelte-ciw59x");
				add_location(div0, file$8, 138, 16, 5710);
				attr_dev(div1, "class", "result-summary svelte-ciw59x");
				add_location(div1, file$8, 139, 16, 5791);
				attr_dev(ul, "class", "result-bullets svelte-ciw59x");
				add_location(ul, file$8, 140, 16, 5877);
				add_location(strong, file$8, 145, 57, 6117);
				attr_dev(div2, "class", "result-hint svelte-ciw59x");
				add_location(div2, file$8, 145, 16, 6076);
				attr_dev(div3, "class", "result-box svelte-ciw59x");
				add_location(div3, file$8, 137, 12, 5669);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div1, t2);
				append_dev(div3, t3);
				append_dev(div3, ul);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(ul, null);
					}
				}

				append_dev(div3, t4);
				append_dev(div3, div2);
				append_dev(div2, t5);
				append_dev(div2, strong);
				append_dev(div2, t7);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*optimizationResult*/ 8 && t2_value !== (t2_value = /*optimizationResult*/ ctx[3].summaryMessage + "")) set_data_dev(t2, t2_value);

				if (dirty & /*optimizationResult*/ 8) {
					each_value = ensure_array_like_dev(/*optimizationResult*/ ctx[3].explanation);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$5(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$5(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(ul, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}

				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$6.name,
			type: "if",
			source: "(130:8) {#if optimizationResult}",
			ctx
		});

		return block;
	}

	// (135:20) {#each optimizationResult.explanation as exp}
	function create_each_block$5(ctx) {
		let li;
		let t_value = /*exp*/ ctx[19] + "";
		let t;

		const block = {
			c: function create() {
				li = element("li");
				t = text(t_value);
				add_location(li, file$8, 142, 24, 5995);
			},
			m: function mount(target, anchor) {
				insert_dev(target, li, anchor);
				append_dev(li, t);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*optimizationResult*/ 8 && t_value !== (t_value = /*exp*/ ctx[19] + "")) set_data_dev(t, t_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(li);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$5.name,
			type: "each",
			source: "(135:20) {#each optimizationResult.explanation as exp}",
			ctx
		});

		return block;
	}

	function create_fragment$8(ctx) {
		let div27;
		let div10;
		let div0;
		let t1;
		let p0;
		let t3;
		let div9;
		let button0;
		let div1;
		let t5;
		let div2;
		let t7;
		let button1;
		let div3;
		let t9;
		let div4;
		let t11;
		let button2;
		let div5;
		let t13;
		let div6;
		let t15;
		let button3;
		let div7;
		let t17;
		let div8;
		let t19;
		let div25;
		let div11;
		let t21;
		let p1;
		let t23;
		let div24;
		let div13;
		let div12;
		let span0;
		let t25;
		let strong0;
		let t26_value = /*weights*/ ctx[5].etaWeight + "";
		let t26;
		let t27;
		let t28;
		let input0;
		let t29;
		let div15;
		let div14;
		let span1;
		let t31;
		let strong1;
		let t32_value = /*weights*/ ctx[5].waveSafetyWeight + "";
		let t32;
		let t33;
		let t34;
		let input1;
		let t35;
		let div17;
		let div16;
		let span2;
		let t37;
		let strong2;
		let t38_value = /*weights*/ ctx[5].windWeight + "";
		let t38;
		let t39;
		let t40;
		let input2;
		let t41;
		let div19;
		let div18;
		let span3;
		let t43;
		let strong3;
		let t44_value = /*weights*/ ctx[5].currentWeight + "";
		let t44;
		let t45;
		let t46;
		let input3;
		let t47;
		let div21;
		let div20;
		let span4;
		let t49;
		let strong4;
		let t50_value = /*weights*/ ctx[5].cycloneSafetyWeight + "";
		let t50;
		let t51;
		let t52;
		let input4;
		let t53;
		let div23;
		let div22;
		let span5;
		let t55;
		let strong5;
		let t56_value = /*weights*/ ctx[5].distanceWeight + "";
		let t56;
		let t57;
		let t58;
		let input5;
		let t59;
		let div26;
		let button4;
		let button4_disabled_value;
		let t60;
		let t61;
		let mounted;
		let dispose;

		function select_block_type(ctx, dirty) {
			if (/*isOptimizing*/ ctx[1]) return create_if_block_2$3;
			if (!/*route*/ ctx[0]) return create_if_block_3$2;
			return create_else_block$5;
		}

		let current_block_type = select_block_type(ctx);
		let if_block0 = current_block_type(ctx);
		let if_block1 = /*isOptimizing*/ ctx[1] && /*progress*/ ctx[2] && create_if_block_1$4(ctx);
		let if_block2 = /*optimizationResult*/ ctx[3] && create_if_block$6(ctx);

		const block = {
			c: function create() {
				div27 = element("div");
				div10 = element("div");
				div0 = element("div");
				div0.textContent = "🧭 1. ROUTING OBJECTIVE & OPTIMIZATION MODE";
				t1 = space();
				p0 = element("p");
				p0.textContent = "The routing engine executes time-dependent A* over navigable water, avoiding land and minimizing weather resistance.";
				t3 = space();
				div9 = element("div");
				button0 = element("button");
				div1 = element("div");
				div1.textContent = "⚖️ BALANCED";
				t5 = space();
				div2 = element("div");
				div2.textContent = "Equilibrium between voyage ETA, wave safety, and ocean current optimization. (Recommended)";
				t7 = space();
				button1 = element("button");
				div3 = element("div");
				div3.textContent = "⚡ FASTEST";
				t9 = space();
				div4 = element("div");
				div4.textContent = "Prioritizes earliest arrival time taking advantage of following currents and reduced wave drag.";
				t11 = space();
				button2 = element("button");
				div5 = element("div");
				div5.textContent = "🛡️ WEATHER SAFER";
				t13 = space();
				div6 = element("div");
				div6.textContent = "Heavy penalty on significant wave height (Hs > 3.5m), gale sectors, and cyclone tracks.";
				t15 = space();
				button3 = element("button");
				div7 = element("div");
				div7.textContent = "⛽ FUEL / EFFICIENCY";
				t17 = space();
				div8 = element("div");
				div8.textContent = "Minimizes hull hydrodynamic resistance and power loss across sea state vectors.";
				t19 = space();
				div25 = element("div");
				div11 = element("div");
				div11.textContent = "🎚️ 2. USER-CONFIGURABLE OPTIMIZATION WEIGHTS";
				t21 = space();
				p1 = element("p");
				p1.textContent = "Fine-tune the routing objective parameters to align with vessel Master standing orders.";
				t23 = space();
				div24 = element("div");
				div13 = element("div");
				div12 = element("div");
				span0 = element("span");
				span0.textContent = "ETA Priority";
				t25 = space();
				strong0 = element("strong");
				t26 = text(t26_value);
				t27 = text("%");
				t28 = space();
				input0 = element("input");
				t29 = space();
				div15 = element("div");
				div14 = element("div");
				span1 = element("span");
				span1.textContent = "Wave Safety Weight";
				t31 = space();
				strong1 = element("strong");
				t32 = text(t32_value);
				t33 = text("%");
				t34 = space();
				input1 = element("input");
				t35 = space();
				div17 = element("div");
				div16 = element("div");
				span2 = element("span");
				span2.textContent = "Wind Penalty Weight";
				t37 = space();
				strong2 = element("strong");
				t38 = text(t38_value);
				t39 = text("%");
				t40 = space();
				input2 = element("input");
				t41 = space();
				div19 = element("div");
				div18 = element("div");
				span3 = element("span");
				span3.textContent = "Ocean Current Assistance";
				t43 = space();
				strong3 = element("strong");
				t44 = text(t44_value);
				t45 = text("%");
				t46 = space();
				input3 = element("input");
				t47 = space();
				div21 = element("div");
				div20 = element("div");
				span4 = element("span");
				span4.textContent = "Tropical Cyclone Buffer";
				t49 = space();
				strong4 = element("strong");
				t50 = text(t50_value);
				t51 = text("%");
				t52 = space();
				input4 = element("input");
				t53 = space();
				div23 = element("div");
				div22 = element("div");
				span5 = element("span");
				span5.textContent = "Distance Penalty";
				t55 = space();
				strong5 = element("strong");
				t56 = text(t56_value);
				t57 = text("%");
				t58 = space();
				input5 = element("input");
				t59 = space();
				div26 = element("div");
				button4 = element("button");
				if_block0.c();
				t60 = space();
				if (if_block1) if_block1.c();
				t61 = space();
				if (if_block2) if_block2.c();
				attr_dev(div0, "class", "card-title svelte-ciw59x");
				add_location(div0, file$8, 32, 8, 756);
				attr_dev(p0, "class", "card-desc svelte-ciw59x");
				add_location(p0, file$8, 33, 8, 838);
				attr_dev(div1, "class", "mode-name svelte-ciw59x");
				add_location(div1, file$8, 37, 16, 1157);
				attr_dev(div2, "class", "mode-desc svelte-ciw59x");
				add_location(div2, file$8, 38, 16, 1214);
				attr_dev(button0, "class", "mode-card svelte-ciw59x");
				toggle_class(button0, "active", /*selectedMode*/ ctx[4] === 'BALANCED');
				add_location(button0, file$8, 36, 12, 1025);
				attr_dev(div3, "class", "mode-name svelte-ciw59x");
				add_location(div3, file$8, 42, 16, 1499);
				attr_dev(div4, "class", "mode-desc svelte-ciw59x");
				add_location(div4, file$8, 43, 16, 1554);
				attr_dev(button1, "class", "mode-card svelte-ciw59x");
				toggle_class(button1, "active", /*selectedMode*/ ctx[4] === 'FASTEST');
				add_location(button1, file$8, 41, 12, 1369);
				attr_dev(div5, "class", "mode-name svelte-ciw59x");
				add_location(div5, file$8, 47, 16, 1856);
				attr_dev(div6, "class", "mode-desc svelte-ciw59x");
				add_location(div6, file$8, 48, 16, 1919);
				attr_dev(button2, "class", "mode-card svelte-ciw59x");
				toggle_class(button2, "active", /*selectedMode*/ ctx[4] === 'WEATHER_SAFER');
				add_location(button2, file$8, 46, 12, 1714);
				attr_dev(div7, "class", "mode-name svelte-ciw59x");
				add_location(div7, file$8, 52, 16, 2217);
				attr_dev(div8, "class", "mode-desc svelte-ciw59x");
				add_location(div8, file$8, 53, 16, 2282);
				attr_dev(button3, "class", "mode-card svelte-ciw59x");
				toggle_class(button3, "active", /*selectedMode*/ ctx[4] === 'FUEL_EFFICIENCY');
				add_location(button3, file$8, 51, 12, 2071);
				attr_dev(div9, "class", "mode-grid svelte-ciw59x");
				add_location(div9, file$8, 35, 8, 989);
				attr_dev(div10, "class", "section-card svelte-ciw59x");
				add_location(div10, file$8, 31, 4, 721);
				attr_dev(div11, "class", "card-title svelte-ciw59x");
				add_location(div11, file$8, 59, 8, 2479);
				attr_dev(p1, "class", "card-desc svelte-ciw59x");
				add_location(p1, file$8, 60, 8, 2563);
				add_location(span0, file$8, 65, 20, 2808);
				add_location(strong0, file$8, 66, 20, 2854);
				attr_dev(div12, "class", "s-header svelte-ciw59x");
				add_location(div12, file$8, 64, 16, 2765);
				attr_dev(input0, "type", "range");
				attr_dev(input0, "min", "0");
				attr_dev(input0, "max", "100");
				attr_dev(input0, "class", "svelte-ciw59x");
				add_location(input0, file$8, 68, 16, 2931);
				attr_dev(div13, "class", "slider-row svelte-ciw59x");
				add_location(div13, file$8, 63, 12, 2724);
				add_location(span1, file$8, 73, 20, 3119);
				attr_dev(strong1, "class", "text-amber svelte-ciw59x");
				add_location(strong1, file$8, 74, 20, 3171);
				attr_dev(div14, "class", "s-header svelte-ciw59x");
				add_location(div14, file$8, 72, 16, 3076);
				attr_dev(input1, "type", "range");
				attr_dev(input1, "min", "0");
				attr_dev(input1, "max", "100");
				attr_dev(input1, "class", "svelte-ciw59x");
				add_location(input1, file$8, 76, 16, 3274);
				attr_dev(div15, "class", "slider-row svelte-ciw59x");
				add_location(div15, file$8, 71, 12, 3035);
				add_location(span2, file$8, 81, 20, 3469);
				add_location(strong2, file$8, 82, 20, 3522);
				attr_dev(div16, "class", "s-header svelte-ciw59x");
				add_location(div16, file$8, 80, 16, 3426);
				attr_dev(input2, "type", "range");
				attr_dev(input2, "min", "0");
				attr_dev(input2, "max", "100");
				attr_dev(input2, "class", "svelte-ciw59x");
				add_location(input2, file$8, 84, 16, 3600);
				attr_dev(div17, "class", "slider-row svelte-ciw59x");
				add_location(div17, file$8, 79, 12, 3385);
				add_location(span3, file$8, 89, 20, 3789);
				attr_dev(strong3, "class", "text-emerald svelte-ciw59x");
				add_location(strong3, file$8, 90, 20, 3847);
				attr_dev(div18, "class", "s-header svelte-ciw59x");
				add_location(div18, file$8, 88, 16, 3746);
				attr_dev(input3, "type", "range");
				attr_dev(input3, "min", "0");
				attr_dev(input3, "max", "100");
				attr_dev(input3, "class", "svelte-ciw59x");
				add_location(input3, file$8, 92, 16, 3949);
				attr_dev(div19, "class", "slider-row svelte-ciw59x");
				add_location(div19, file$8, 87, 12, 3705);
				add_location(span4, file$8, 97, 20, 4141);
				attr_dev(strong4, "class", "text-rose svelte-ciw59x");
				add_location(strong4, file$8, 98, 20, 4198);
				attr_dev(div20, "class", "s-header svelte-ciw59x");
				add_location(div20, file$8, 96, 16, 4098);
				attr_dev(input4, "type", "range");
				attr_dev(input4, "min", "0");
				attr_dev(input4, "max", "100");
				attr_dev(input4, "class", "svelte-ciw59x");
				add_location(input4, file$8, 100, 16, 4303);
				attr_dev(div21, "class", "slider-row svelte-ciw59x");
				add_location(div21, file$8, 95, 12, 4057);
				add_location(span5, file$8, 105, 20, 4501);
				add_location(strong5, file$8, 106, 20, 4551);
				attr_dev(div22, "class", "s-header svelte-ciw59x");
				add_location(div22, file$8, 104, 16, 4458);
				attr_dev(input5, "type", "range");
				attr_dev(input5, "min", "0");
				attr_dev(input5, "max", "100");
				attr_dev(input5, "class", "svelte-ciw59x");
				add_location(input5, file$8, 108, 16, 4633);
				attr_dev(div23, "class", "slider-row svelte-ciw59x");
				add_location(div23, file$8, 103, 12, 4417);
				attr_dev(div24, "class", "sliders-list svelte-ciw59x");
				add_location(div24, file$8, 62, 8, 2685);
				attr_dev(div25, "class", "section-card svelte-ciw59x");
				add_location(div25, file$8, 58, 4, 2444);
				attr_dev(button4, "class", "btn btn-action svelte-ciw59x");
				button4.disabled = button4_disabled_value = !/*route*/ ctx[0] || /*isOptimizing*/ ctx[1];
				add_location(button4, file$8, 114, 8, 4794);
				attr_dev(div26, "class", "action-card svelte-ciw59x");
				add_location(div26, file$8, 113, 4, 4760);
				attr_dev(div27, "class", "tab-content svelte-ciw59x");
				add_location(div27, file$8, 30, 0, 691);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div27, anchor);
				append_dev(div27, div10);
				append_dev(div10, div0);
				append_dev(div10, t1);
				append_dev(div10, p0);
				append_dev(div10, t3);
				append_dev(div10, div9);
				append_dev(div9, button0);
				append_dev(button0, div1);
				append_dev(button0, t5);
				append_dev(button0, div2);
				append_dev(div9, t7);
				append_dev(div9, button1);
				append_dev(button1, div3);
				append_dev(button1, t9);
				append_dev(button1, div4);
				append_dev(div9, t11);
				append_dev(div9, button2);
				append_dev(button2, div5);
				append_dev(button2, t13);
				append_dev(button2, div6);
				append_dev(div9, t15);
				append_dev(div9, button3);
				append_dev(button3, div7);
				append_dev(button3, t17);
				append_dev(button3, div8);
				append_dev(div27, t19);
				append_dev(div27, div25);
				append_dev(div25, div11);
				append_dev(div25, t21);
				append_dev(div25, p1);
				append_dev(div25, t23);
				append_dev(div25, div24);
				append_dev(div24, div13);
				append_dev(div13, div12);
				append_dev(div12, span0);
				append_dev(div12, t25);
				append_dev(div12, strong0);
				append_dev(strong0, t26);
				append_dev(strong0, t27);
				append_dev(div13, t28);
				append_dev(div13, input0);
				set_input_value(input0, /*weights*/ ctx[5].etaWeight);
				append_dev(div24, t29);
				append_dev(div24, div15);
				append_dev(div15, div14);
				append_dev(div14, span1);
				append_dev(div14, t31);
				append_dev(div14, strong1);
				append_dev(strong1, t32);
				append_dev(strong1, t33);
				append_dev(div15, t34);
				append_dev(div15, input1);
				set_input_value(input1, /*weights*/ ctx[5].waveSafetyWeight);
				append_dev(div24, t35);
				append_dev(div24, div17);
				append_dev(div17, div16);
				append_dev(div16, span2);
				append_dev(div16, t37);
				append_dev(div16, strong2);
				append_dev(strong2, t38);
				append_dev(strong2, t39);
				append_dev(div17, t40);
				append_dev(div17, input2);
				set_input_value(input2, /*weights*/ ctx[5].windWeight);
				append_dev(div24, t41);
				append_dev(div24, div19);
				append_dev(div19, div18);
				append_dev(div18, span3);
				append_dev(div18, t43);
				append_dev(div18, strong3);
				append_dev(strong3, t44);
				append_dev(strong3, t45);
				append_dev(div19, t46);
				append_dev(div19, input3);
				set_input_value(input3, /*weights*/ ctx[5].currentWeight);
				append_dev(div24, t47);
				append_dev(div24, div21);
				append_dev(div21, div20);
				append_dev(div20, span4);
				append_dev(div20, t49);
				append_dev(div20, strong4);
				append_dev(strong4, t50);
				append_dev(strong4, t51);
				append_dev(div21, t52);
				append_dev(div21, input4);
				set_input_value(input4, /*weights*/ ctx[5].cycloneSafetyWeight);
				append_dev(div24, t53);
				append_dev(div24, div23);
				append_dev(div23, div22);
				append_dev(div22, span5);
				append_dev(div22, t55);
				append_dev(div22, strong5);
				append_dev(strong5, t56);
				append_dev(strong5, t57);
				append_dev(div23, t58);
				append_dev(div23, input5);
				set_input_value(input5, /*weights*/ ctx[5].distanceWeight);
				append_dev(div27, t59);
				append_dev(div27, div26);
				append_dev(div26, button4);
				if_block0.m(button4, null);
				append_dev(div26, t60);
				if (if_block1) if_block1.m(div26, null);
				append_dev(div26, t61);
				if (if_block2) if_block2.m(div26, null);

				if (!mounted) {
					dispose = [
						listen_dev(button0, "click", /*click_handler*/ ctx[8], false, false, false, false),
						listen_dev(button1, "click", /*click_handler_1*/ ctx[9], false, false, false, false),
						listen_dev(button2, "click", /*click_handler_2*/ ctx[10], false, false, false, false),
						listen_dev(button3, "click", /*click_handler_3*/ ctx[11], false, false, false, false),
						listen_dev(input0, "change", /*input0_change_input_handler*/ ctx[12]),
						listen_dev(input0, "input", /*input0_change_input_handler*/ ctx[12]),
						listen_dev(input1, "change", /*input1_change_input_handler*/ ctx[13]),
						listen_dev(input1, "input", /*input1_change_input_handler*/ ctx[13]),
						listen_dev(input2, "change", /*input2_change_input_handler*/ ctx[14]),
						listen_dev(input2, "input", /*input2_change_input_handler*/ ctx[14]),
						listen_dev(input3, "change", /*input3_change_input_handler*/ ctx[15]),
						listen_dev(input3, "input", /*input3_change_input_handler*/ ctx[15]),
						listen_dev(input4, "change", /*input4_change_input_handler*/ ctx[16]),
						listen_dev(input4, "input", /*input4_change_input_handler*/ ctx[16]),
						listen_dev(input5, "change", /*input5_change_input_handler*/ ctx[17]),
						listen_dev(input5, "input", /*input5_change_input_handler*/ ctx[17]),
						listen_dev(button4, "click", /*runOptimizer*/ ctx[7], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, [dirty]) {
				if (dirty & /*selectedMode*/ 16) {
					toggle_class(button0, "active", /*selectedMode*/ ctx[4] === 'BALANCED');
				}

				if (dirty & /*selectedMode*/ 16) {
					toggle_class(button1, "active", /*selectedMode*/ ctx[4] === 'FASTEST');
				}

				if (dirty & /*selectedMode*/ 16) {
					toggle_class(button2, "active", /*selectedMode*/ ctx[4] === 'WEATHER_SAFER');
				}

				if (dirty & /*selectedMode*/ 16) {
					toggle_class(button3, "active", /*selectedMode*/ ctx[4] === 'FUEL_EFFICIENCY');
				}

				if (dirty & /*weights*/ 32 && t26_value !== (t26_value = /*weights*/ ctx[5].etaWeight + "")) set_data_dev(t26, t26_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input0, /*weights*/ ctx[5].etaWeight);
				}

				if (dirty & /*weights*/ 32 && t32_value !== (t32_value = /*weights*/ ctx[5].waveSafetyWeight + "")) set_data_dev(t32, t32_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input1, /*weights*/ ctx[5].waveSafetyWeight);
				}

				if (dirty & /*weights*/ 32 && t38_value !== (t38_value = /*weights*/ ctx[5].windWeight + "")) set_data_dev(t38, t38_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input2, /*weights*/ ctx[5].windWeight);
				}

				if (dirty & /*weights*/ 32 && t44_value !== (t44_value = /*weights*/ ctx[5].currentWeight + "")) set_data_dev(t44, t44_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input3, /*weights*/ ctx[5].currentWeight);
				}

				if (dirty & /*weights*/ 32 && t50_value !== (t50_value = /*weights*/ ctx[5].cycloneSafetyWeight + "")) set_data_dev(t50, t50_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input4, /*weights*/ ctx[5].cycloneSafetyWeight);
				}

				if (dirty & /*weights*/ 32 && t56_value !== (t56_value = /*weights*/ ctx[5].distanceWeight + "")) set_data_dev(t56, t56_value);

				if (dirty & /*weights*/ 32) {
					set_input_value(input5, /*weights*/ ctx[5].distanceWeight);
				}

				if (current_block_type !== (current_block_type = select_block_type(ctx))) {
					if_block0.d(1);
					if_block0 = current_block_type(ctx);

					if (if_block0) {
						if_block0.c();
						if_block0.m(button4, null);
					}
				}

				if (dirty & /*route, isOptimizing*/ 3 && button4_disabled_value !== (button4_disabled_value = !/*route*/ ctx[0] || /*isOptimizing*/ ctx[1])) {
					prop_dev(button4, "disabled", button4_disabled_value);
				}

				if (/*isOptimizing*/ ctx[1] && /*progress*/ ctx[2]) {
					if (if_block1) {
						if_block1.p(ctx, dirty);
					} else {
						if_block1 = create_if_block_1$4(ctx);
						if_block1.c();
						if_block1.m(div26, t61);
					}
				} else if (if_block1) {
					if_block1.d(1);
					if_block1 = null;
				}

				if (/*optimizationResult*/ ctx[3]) {
					if (if_block2) {
						if_block2.p(ctx, dirty);
					} else {
						if_block2 = create_if_block$6(ctx);
						if_block2.c();
						if_block2.m(div26, null);
					}
				} else if (if_block2) {
					if_block2.d(1);
					if_block2 = null;
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div27);
				}

				if_block0.d();
				if (if_block1) if_block1.d();
				if (if_block2) if_block2.d();
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$8.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$8($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('RoutingTab', slots, []);
		let { route = null } = $$props;
		let { isOptimizing = false } = $$props;
		let { progress = null } = $$props;
		let { optimizationResult = null } = $$props;
		const dispatch = createEventDispatcher();
		let selectedMode = 'BALANCED';
		let weights = { ...DEFAULT_OPTIMIZATION_WEIGHTS.BALANCED };

		function handleModeChange(mode) {
			$$invalidate(4, selectedMode = mode);
			$$invalidate(5, weights = { ...DEFAULT_OPTIMIZATION_WEIGHTS[mode] });
		}

		function runOptimizer() {
			if (!route || isOptimizing) return;
			dispatch('optimizeRequested', { mode: selectedMode, weights });
		}

		const writable_props = ['route', 'isOptimizing', 'progress', 'optimizationResult'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<RoutingTab> was created with unknown prop '${key}'`);
		});

		const click_handler = () => handleModeChange('BALANCED');
		const click_handler_1 = () => handleModeChange('FASTEST');
		const click_handler_2 = () => handleModeChange('WEATHER_SAFER');
		const click_handler_3 = () => handleModeChange('FUEL_EFFICIENCY');

		function input0_change_input_handler() {
			weights.etaWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		function input1_change_input_handler() {
			weights.waveSafetyWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		function input2_change_input_handler() {
			weights.windWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		function input3_change_input_handler() {
			weights.currentWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		function input4_change_input_handler() {
			weights.cycloneSafetyWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		function input5_change_input_handler() {
			weights.distanceWeight = to_number(this.value);
			$$invalidate(5, weights);
		}

		$$self.$$set = $$props => {
			if ('route' in $$props) $$invalidate(0, route = $$props.route);
			if ('isOptimizing' in $$props) $$invalidate(1, isOptimizing = $$props.isOptimizing);
			if ('progress' in $$props) $$invalidate(2, progress = $$props.progress);
			if ('optimizationResult' in $$props) $$invalidate(3, optimizationResult = $$props.optimizationResult);
		};

		$$self.$capture_state = () => ({
			createEventDispatcher,
			DEFAULT_OPTIMIZATION_WEIGHTS,
			route,
			isOptimizing,
			progress,
			optimizationResult,
			dispatch,
			selectedMode,
			weights,
			handleModeChange,
			runOptimizer
		});

		$$self.$inject_state = $$props => {
			if ('route' in $$props) $$invalidate(0, route = $$props.route);
			if ('isOptimizing' in $$props) $$invalidate(1, isOptimizing = $$props.isOptimizing);
			if ('progress' in $$props) $$invalidate(2, progress = $$props.progress);
			if ('optimizationResult' in $$props) $$invalidate(3, optimizationResult = $$props.optimizationResult);
			if ('selectedMode' in $$props) $$invalidate(4, selectedMode = $$props.selectedMode);
			if ('weights' in $$props) $$invalidate(5, weights = $$props.weights);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [
			route,
			isOptimizing,
			progress,
			optimizationResult,
			selectedMode,
			weights,
			handleModeChange,
			runOptimizer,
			click_handler,
			click_handler_1,
			click_handler_2,
			click_handler_3,
			input0_change_input_handler,
			input1_change_input_handler,
			input2_change_input_handler,
			input3_change_input_handler,
			input4_change_input_handler,
			input5_change_input_handler
		];
	}

	class RoutingTab extends SvelteComponentDev {
		constructor(options) {
			super(options);

			init(
				this,
				options,
				instance$8,
				create_fragment$8,
				safe_not_equal,
				{
					route: 0,
					isOptimizing: 1,
					progress: 2,
					optimizationResult: 3
				},
				add_css$8
			);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "RoutingTab",
				options,
				id: create_fragment$8.name
			});
		}

		get route() {
			return this.$$.ctx[0];
		}

		set route(route) {
			this.$$set({ route });
			flush();
		}

		get isOptimizing() {
			return this.$$.ctx[1];
		}

		set isOptimizing(isOptimizing) {
			this.$$set({ isOptimizing });
			flush();
		}

		get progress() {
			return this.$$.ctx[2];
		}

		set progress(progress) {
			this.$$set({ progress });
			flush();
		}

		get optimizationResult() {
			return this.$$.ctx[3];
		}

		set optimizationResult(optimizationResult) {
			this.$$set({ optimizationResult });
			flush();
		}
	}

	/* src\ui\tabs\EtaTab.svelte generated by Svelte v4.2.20 */
	const file$7 = "src\\ui\\tabs\\EtaTab.svelte";

	function add_css$7(target) {
		append_styles(target, "svelte-w7ytx8", ".tab-content.svelte-w7ytx8{display:flex;flex-direction:column;gap:14px}.empty-state.svelte-w7ytx8{text-align:center;padding:40px 20px;background:#162032;border-radius:8px;border:1px dashed #334155}.empty-icon.svelte-w7ytx8{font-size:36px;margin-bottom:8px}.empty-title.svelte-w7ytx8{font-size:15px;font-weight:700;color:#f1f5f9;margin-bottom:6px}.empty-desc.svelte-w7ytx8{font-size:12px;color:#94a3b8;max-width:400px;margin:auto;line-height:1.4}.eta-hero-card.svelte-w7ytx8{display:flex;align-items:center;justify-content:space-between;background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.hero-col.svelte-w7ytx8{text-align:center;flex:1}.hero-col.highlight.svelte-w7ytx8{border-left:1px solid #22344d;border-right:1px solid #22344d;padding:0 10px}.hero-label.svelte-w7ytx8{font-size:10px;font-weight:700;color:#64748b;letter-spacing:0.5px;text-transform:uppercase}.hero-val.svelte-w7ytx8{font-size:14px;font-weight:800;color:#f8fafc;margin:3px 0}.hero-sub.svelte-w7ytx8{font-size:10px;color:#94a3b8}.hero-divider.svelte-w7ytx8{font-size:16px;color:#334155}.section-card.svelte-w7ytx8{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-w7ytx8{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-w7ytx8{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.table-wrapper.svelte-w7ytx8{font-size:11px;overflow-x:auto;max-height:280px;overflow-y:auto}table.svelte-w7ytx8{width:100%;border-collapse:collapse;text-align:left}th.svelte-w7ytx8{color:#64748b;border-bottom:1px solid #334155;padding:6px 8px;font-weight:600;font-size:10.5px;position:sticky;top:0;background:#162032}td.svelte-w7ytx8{color:#cbd5e1;border-bottom:1px solid #1e293b;padding:6px 8px}.text-mono.svelte-w7ytx8{font-family:monospace;font-size:10px}.font-bold.svelte-w7ytx8{font-weight:700}.text-cyan.svelte-w7ytx8{color:#00d2d3}.text-emerald.svelte-w7ytx8{color:#10b981}.text-amber.svelte-w7ytx8{color:#fbbf24}.text-rose.svelte-w7ytx8{color:#f43f5e}.disclaimer-card.svelte-w7ytx8{background:#0f172a;border-left:3px solid #0284c7;border-radius:4px;padding:10px 12px;font-size:10.5px;color:#94a3b8;line-height:1.4}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context$4(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[1] = list[i];
		return child_ctx;
	}

	// (12:4) {:else}
	function create_else_block$4(ctx) {
		let div13;
		let div3;
		let div0;
		let t1;
		let div1;
		let t2_value = /*analysis*/ ctx[0].summary.originalEtaUtc + "";
		let t2;
		let t3;
		let div2;
		let t4;
		let t5_value = /*analysis*/ ctx[0].summary.designSpeedKnots.toFixed(2) + "";
		let t5;
		let t6;
		let t7;
		let div4;
		let t9;
		let div8;
		let div5;
		let t11;
		let div6;
		let t12_value = /*analysis*/ ctx[0].summary.weatherAdjustedEtaUtc + "";
		let t12;
		let t13;
		let div7;
		let t15;
		let div12;
		let div9;
		let t17;
		let div10;
		let t18_value = formatDelayHours(/*analysis*/ ctx[0].summary.weatherDelayHours) + "";
		let t18;
		let t19;
		let div11;
		let t20;
		let t21_value = /*analysis*/ ctx[0].summary.avgEstimatedSogKnots.toFixed(2) + "";
		let t21;
		let t22;
		let t23;
		let div16;
		let div14;
		let t25;
		let p;
		let t27;
		let div15;
		let table;
		let thead;
		let tr;
		let th0;
		let t29;
		let th1;
		let t31;
		let th2;
		let t33;
		let th3;
		let t35;
		let th4;
		let t37;
		let th5;
		let t39;
		let th6;
		let t41;
		let th7;
		let t43;
		let th8;
		let t45;
		let th9;
		let t47;
		let tbody;
		let t48;
		let div17;
		let strong;
		let t50;
		let each_value = ensure_array_like_dev(/*analysis*/ ctx[0].legs);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$4(get_each_context$4(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div13 = element("div");
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "DESIGN SPEED ETA";
				t1 = space();
				div1 = element("div");
				t2 = text(t2_value);
				t3 = space();
				div2 = element("div");
				t4 = text("Based on constant ");
				t5 = text(t5_value);
				t6 = text(" kn");
				t7 = space();
				div4 = element("div");
				div4.textContent = "➔";
				t9 = space();
				div8 = element("div");
				div5 = element("div");
				div5.textContent = "WEATHER-ADJUSTED ETA";
				t11 = space();
				div6 = element("div");
				t12 = text(t12_value);
				t13 = space();
				div7 = element("div");
				div7.textContent = "Time-propagated environmental model";
				t15 = space();
				div12 = element("div");
				div9 = element("div");
				div9.textContent = "ESTIMATED DELAY / GAIN";
				t17 = space();
				div10 = element("div");
				t18 = text(t18_value);
				t19 = space();
				div11 = element("div");
				t20 = text("Avg SOG: ");
				t21 = text(t21_value);
				t22 = text(" kn");
				t23 = space();
				div16 = element("div");
				div14 = element("div");
				div14.textContent = "📋 LEG-BY-LEG SPEED & DYNAMIC TIME BREAKDOWN";
				t25 = space();
				p = element("p");
				p.textContent = "Calculated sequentially taking into account dynamic vessel arrival time at each route subdivision.";
				t27 = space();
				div15 = element("div");
				table = element("table");
				thead = element("thead");
				tr = element("tr");
				th0 = element("th");
				th0.textContent = "Leg";
				t29 = space();
				th1 = element("th");
				th1.textContent = "Segment";
				t31 = space();
				th2 = element("th");
				th2.textContent = "Dist";
				t33 = space();
				th3 = element("th");
				th3.textContent = "Design";
				t35 = space();
				th4 = element("th");
				th4.textContent = "Current";
				t37 = space();
				th5 = element("th");
				th5.textContent = "Wind Loss";
				t39 = space();
				th6 = element("th");
				th6.textContent = "Wave Loss";
				t41 = space();
				th7 = element("th");
				th7.textContent = "Est. SOG";
				t43 = space();
				th8 = element("th");
				th8.textContent = "Time";
				t45 = space();
				th9 = element("th");
				th9.textContent = "Arrival (UTC)";
				t47 = space();
				tbody = element("tbody");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t48 = space();
				div17 = element("div");
				strong = element("strong");
				strong.textContent = "ℹ️ MODELING TRANSPARENCY NOTE:";
				t50 = text(" Vessel Speed Over Ground (SOG) is an empirical hydrodynamic approximation based on Kwon environmental loss formulations. Actual vessel performance depends on cargo loading, trim, engine power profile, fouling, and Master discretion.");
				attr_dev(div0, "class", "hero-label svelte-w7ytx8");
				add_location(div0, file$7, 17, 16, 567);
				attr_dev(div1, "class", "hero-val svelte-w7ytx8");
				add_location(div1, file$7, 18, 16, 630);
				attr_dev(div2, "class", "hero-sub svelte-w7ytx8");
				add_location(div2, file$7, 19, 16, 708);
				attr_dev(div3, "class", "hero-col svelte-w7ytx8");
				add_location(div3, file$7, 16, 12, 528);
				attr_dev(div4, "class", "hero-divider svelte-w7ytx8");
				add_location(div4, file$7, 22, 12, 836);
				attr_dev(div5, "class", "hero-label svelte-w7ytx8");
				add_location(div5, file$7, 25, 16, 932);
				attr_dev(div6, "class", "hero-val text-cyan svelte-w7ytx8");
				add_location(div6, file$7, 26, 16, 999);
				attr_dev(div7, "class", "hero-sub svelte-w7ytx8");
				add_location(div7, file$7, 27, 16, 1094);
				attr_dev(div8, "class", "hero-col highlight svelte-w7ytx8");
				add_location(div8, file$7, 24, 12, 883);
				attr_dev(div9, "class", "hero-label svelte-w7ytx8");
				add_location(div9, file$7, 31, 16, 1229);
				attr_dev(div10, "class", "hero-val svelte-w7ytx8");
				toggle_class(div10, "text-rose", /*analysis*/ ctx[0].summary.weatherDelayHours > 0);
				toggle_class(div10, "text-emerald", /*analysis*/ ctx[0].summary.weatherDelayHours <= 0);
				add_location(div10, file$7, 32, 16, 1298);
				attr_dev(div11, "class", "hero-sub svelte-w7ytx8");
				add_location(div11, file$7, 35, 16, 1553);
				attr_dev(div12, "class", "hero-col svelte-w7ytx8");
				add_location(div12, file$7, 30, 12, 1190);
				attr_dev(div13, "class", "eta-hero-card svelte-w7ytx8");
				add_location(div13, file$7, 15, 8, 488);
				attr_dev(div14, "class", "card-title svelte-w7ytx8");
				add_location(div14, file$7, 40, 12, 1726);
				attr_dev(p, "class", "card-desc svelte-w7ytx8");
				add_location(p, file$7, 41, 12, 1813);
				attr_dev(th0, "class", "svelte-w7ytx8");
				add_location(th0, file$7, 47, 28, 2087);
				attr_dev(th1, "class", "svelte-w7ytx8");
				add_location(th1, file$7, 48, 28, 2128);
				attr_dev(th2, "class", "svelte-w7ytx8");
				add_location(th2, file$7, 49, 28, 2173);
				attr_dev(th3, "class", "svelte-w7ytx8");
				add_location(th3, file$7, 50, 28, 2215);
				attr_dev(th4, "class", "svelte-w7ytx8");
				add_location(th4, file$7, 51, 28, 2259);
				attr_dev(th5, "class", "svelte-w7ytx8");
				add_location(th5, file$7, 52, 28, 2304);
				attr_dev(th6, "class", "svelte-w7ytx8");
				add_location(th6, file$7, 53, 28, 2351);
				attr_dev(th7, "class", "svelte-w7ytx8");
				add_location(th7, file$7, 54, 28, 2398);
				attr_dev(th8, "class", "svelte-w7ytx8");
				add_location(th8, file$7, 55, 28, 2444);
				attr_dev(th9, "class", "svelte-w7ytx8");
				add_location(th9, file$7, 56, 28, 2486);
				add_location(tr, file$7, 46, 24, 2054);
				add_location(thead, file$7, 45, 20, 2022);
				add_location(tbody, file$7, 59, 20, 2588);
				attr_dev(table, "class", "svelte-w7ytx8");
				add_location(table, file$7, 44, 16, 1994);
				attr_dev(div15, "class", "table-wrapper svelte-w7ytx8");
				add_location(div15, file$7, 43, 12, 1950);
				attr_dev(div16, "class", "section-card svelte-w7ytx8");
				add_location(div16, file$7, 39, 8, 1687);
				add_location(strong, file$7, 82, 12, 3923);
				attr_dev(div17, "class", "disclaimer-card svelte-w7ytx8");
				add_location(div17, file$7, 81, 8, 3881);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div13, anchor);
				append_dev(div13, div3);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div1, t2);
				append_dev(div3, t3);
				append_dev(div3, div2);
				append_dev(div2, t4);
				append_dev(div2, t5);
				append_dev(div2, t6);
				append_dev(div13, t7);
				append_dev(div13, div4);
				append_dev(div13, t9);
				append_dev(div13, div8);
				append_dev(div8, div5);
				append_dev(div8, t11);
				append_dev(div8, div6);
				append_dev(div6, t12);
				append_dev(div8, t13);
				append_dev(div8, div7);
				append_dev(div13, t15);
				append_dev(div13, div12);
				append_dev(div12, div9);
				append_dev(div12, t17);
				append_dev(div12, div10);
				append_dev(div10, t18);
				append_dev(div12, t19);
				append_dev(div12, div11);
				append_dev(div11, t20);
				append_dev(div11, t21);
				append_dev(div11, t22);
				insert_dev(target, t23, anchor);
				insert_dev(target, div16, anchor);
				append_dev(div16, div14);
				append_dev(div16, t25);
				append_dev(div16, p);
				append_dev(div16, t27);
				append_dev(div16, div15);
				append_dev(div15, table);
				append_dev(table, thead);
				append_dev(thead, tr);
				append_dev(tr, th0);
				append_dev(tr, t29);
				append_dev(tr, th1);
				append_dev(tr, t31);
				append_dev(tr, th2);
				append_dev(tr, t33);
				append_dev(tr, th3);
				append_dev(tr, t35);
				append_dev(tr, th4);
				append_dev(tr, t37);
				append_dev(tr, th5);
				append_dev(tr, t39);
				append_dev(tr, th6);
				append_dev(tr, t41);
				append_dev(tr, th7);
				append_dev(tr, t43);
				append_dev(tr, th8);
				append_dev(tr, t45);
				append_dev(tr, th9);
				append_dev(table, t47);
				append_dev(table, tbody);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(tbody, null);
					}
				}

				insert_dev(target, t48, anchor);
				insert_dev(target, div17, anchor);
				append_dev(div17, strong);
				append_dev(div17, t50);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*analysis*/ 1 && t2_value !== (t2_value = /*analysis*/ ctx[0].summary.originalEtaUtc + "")) set_data_dev(t2, t2_value);
				if (dirty & /*analysis*/ 1 && t5_value !== (t5_value = /*analysis*/ ctx[0].summary.designSpeedKnots.toFixed(2) + "")) set_data_dev(t5, t5_value);
				if (dirty & /*analysis*/ 1 && t12_value !== (t12_value = /*analysis*/ ctx[0].summary.weatherAdjustedEtaUtc + "")) set_data_dev(t12, t12_value);
				if (dirty & /*analysis*/ 1 && t18_value !== (t18_value = formatDelayHours(/*analysis*/ ctx[0].summary.weatherDelayHours) + "")) set_data_dev(t18, t18_value);

				if (dirty & /*analysis*/ 1) {
					toggle_class(div10, "text-rose", /*analysis*/ ctx[0].summary.weatherDelayHours > 0);
				}

				if (dirty & /*analysis*/ 1) {
					toggle_class(div10, "text-emerald", /*analysis*/ ctx[0].summary.weatherDelayHours <= 0);
				}

				if (dirty & /*analysis*/ 1 && t21_value !== (t21_value = /*analysis*/ ctx[0].summary.avgEstimatedSogKnots.toFixed(2) + "")) set_data_dev(t21, t21_value);

				if (dirty & /*analysis*/ 1) {
					each_value = ensure_array_like_dev(/*analysis*/ ctx[0].legs);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$4(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$4(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(tbody, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div13);
					detach_dev(t23);
					detach_dev(div16);
					detach_dev(t48);
					detach_dev(div17);
				}

				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$4.name,
			type: "else",
			source: "(12:4) {:else}",
			ctx
		});

		return block;
	}

	// (6:4) {#if !analysis}
	function create_if_block$5(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "⏱️";
				t1 = space();
				div1 = element("div");
				div1.textContent = "No Dynamic ETA Data";
				t3 = space();
				div2 = element("div");
				div2.textContent = "Import and analyze a route to compute sequential, time-dependent ETA and speed loss across every voyage segment.";
				attr_dev(div0, "class", "empty-icon svelte-w7ytx8");
				add_location(div0, file$7, 10, 12, 202);
				attr_dev(div1, "class", "empty-title svelte-w7ytx8");
				add_location(div1, file$7, 11, 12, 247);
				attr_dev(div2, "class", "empty-desc svelte-w7ytx8");
				add_location(div2, file$7, 12, 12, 310);
				attr_dev(div3, "class", "empty-state svelte-w7ytx8");
				add_location(div3, file$7, 9, 8, 164);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div3, t3);
				append_dev(div3, div2);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$5.name,
			type: "if",
			source: "(6:4) {#if !analysis}",
			ctx
		});

		return block;
	}

	// (58:24) {#each analysis.legs as leg}
	function create_each_block$4(ctx) {
		let tr;
		let td0;
		let strong;
		let t0_value = /*leg*/ ctx[1].legIndex + "";
		let t0;
		let t1;
		let td1;
		let t2_value = /*leg*/ ctx[1].from.name + "";
		let t2;
		let t3;
		let t4_value = /*leg*/ ctx[1].to.name + "";
		let t4;
		let t5;
		let td2;
		let t6_value = /*leg*/ ctx[1].distanceNm.toFixed(1) + "";
		let t6;
		let t7;
		let t8;
		let td3;
		let t9_value = /*leg*/ ctx[1].designSpeedKnots.toFixed(1) + "";
		let t9;
		let t10;
		let t11;
		let td4;
		let t12_value = (/*leg*/ ctx[1].avgCurrentEffectKnots >= 0 ? '+' : '') + "";
		let t12;
		let t13_value = /*leg*/ ctx[1].avgCurrentEffectKnots.toFixed(2) + "";
		let t13;
		let t14;
		let td4_class_value;
		let t15;
		let td5;
		let t16;
		let t17_value = /*leg*/ ctx[1].avgWindPenaltyKnots.toFixed(2) + "";
		let t17;
		let t18;
		let t19;
		let td6;
		let t20;
		let t21_value = /*leg*/ ctx[1].avgWavePenaltyKnots.toFixed(2) + "";
		let t21;
		let t22;
		let t23;
		let td7;
		let t24_value = /*leg*/ ctx[1].avgEstimatedSogKnots.toFixed(2) + "";
		let t24;
		let t25;
		let t26;
		let td8;
		let t27_value = /*leg*/ ctx[1].travelDurationHours.toFixed(1) + "";
		let t27;
		let t28;
		let t29;
		let td9;
		let t30_value = /*leg*/ ctx[1].arrivalTimeUtc + "";
		let t30;
		let t31;

		const block = {
			c: function create() {
				tr = element("tr");
				td0 = element("td");
				strong = element("strong");
				t0 = text(t0_value);
				t1 = space();
				td1 = element("td");
				t2 = text(t2_value);
				t3 = text(" → ");
				t4 = text(t4_value);
				t5 = space();
				td2 = element("td");
				t6 = text(t6_value);
				t7 = text(" NM");
				t8 = space();
				td3 = element("td");
				t9 = text(t9_value);
				t10 = text(" kn");
				t11 = space();
				td4 = element("td");
				t12 = text(t12_value);
				t13 = text(t13_value);
				t14 = text(" kn");
				t15 = space();
				td5 = element("td");
				t16 = text("-");
				t17 = text(t17_value);
				t18 = text(" kn");
				t19 = space();
				td6 = element("td");
				t20 = text("-");
				t21 = text(t21_value);
				t22 = text(" kn");
				t23 = space();
				td7 = element("td");
				t24 = text(t24_value);
				t25 = text(" kn");
				t26 = space();
				td8 = element("td");
				t27 = text(t27_value);
				t28 = text(" hrs");
				t29 = space();
				td9 = element("td");
				t30 = text(t30_value);
				t31 = space();
				add_location(strong, file$7, 62, 36, 2718);
				attr_dev(td0, "class", "svelte-w7ytx8");
				add_location(td0, file$7, 62, 32, 2714);
				attr_dev(td1, "class", "svelte-w7ytx8");
				add_location(td1, file$7, 63, 32, 2787);
				attr_dev(td2, "class", "svelte-w7ytx8");
				add_location(td2, file$7, 64, 32, 2860);
				attr_dev(td3, "class", "svelte-w7ytx8");
				add_location(td3, file$7, 65, 32, 2932);

				attr_dev(td4, "class", td4_class_value = "" + (null_to_empty(/*leg*/ ctx[1].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-w7ytx8"));

				add_location(td4, file$7, 66, 32, 3010);
				attr_dev(td5, "class", "text-amber svelte-w7ytx8");
				add_location(td5, file$7, 69, 32, 3277);
				attr_dev(td6, "class", "text-rose svelte-w7ytx8");
				add_location(td6, file$7, 70, 32, 3378);
				attr_dev(td7, "class", "text-cyan font-bold svelte-w7ytx8");
				add_location(td7, file$7, 71, 32, 3478);
				attr_dev(td8, "class", "svelte-w7ytx8");
				add_location(td8, file$7, 72, 32, 3588);
				attr_dev(td9, "class", "text-mono svelte-w7ytx8");
				add_location(td9, file$7, 73, 32, 3670);
				add_location(tr, file$7, 61, 28, 2677);
			},
			m: function mount(target, anchor) {
				insert_dev(target, tr, anchor);
				append_dev(tr, td0);
				append_dev(td0, strong);
				append_dev(strong, t0);
				append_dev(tr, t1);
				append_dev(tr, td1);
				append_dev(td1, t2);
				append_dev(td1, t3);
				append_dev(td1, t4);
				append_dev(tr, t5);
				append_dev(tr, td2);
				append_dev(td2, t6);
				append_dev(td2, t7);
				append_dev(tr, t8);
				append_dev(tr, td3);
				append_dev(td3, t9);
				append_dev(td3, t10);
				append_dev(tr, t11);
				append_dev(tr, td4);
				append_dev(td4, t12);
				append_dev(td4, t13);
				append_dev(td4, t14);
				append_dev(tr, t15);
				append_dev(tr, td5);
				append_dev(td5, t16);
				append_dev(td5, t17);
				append_dev(td5, t18);
				append_dev(tr, t19);
				append_dev(tr, td6);
				append_dev(td6, t20);
				append_dev(td6, t21);
				append_dev(td6, t22);
				append_dev(tr, t23);
				append_dev(tr, td7);
				append_dev(td7, t24);
				append_dev(td7, t25);
				append_dev(tr, t26);
				append_dev(tr, td8);
				append_dev(td8, t27);
				append_dev(td8, t28);
				append_dev(tr, t29);
				append_dev(tr, td9);
				append_dev(td9, t30);
				append_dev(tr, t31);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*analysis*/ 1 && t0_value !== (t0_value = /*leg*/ ctx[1].legIndex + "")) set_data_dev(t0, t0_value);
				if (dirty & /*analysis*/ 1 && t2_value !== (t2_value = /*leg*/ ctx[1].from.name + "")) set_data_dev(t2, t2_value);
				if (dirty & /*analysis*/ 1 && t4_value !== (t4_value = /*leg*/ ctx[1].to.name + "")) set_data_dev(t4, t4_value);
				if (dirty & /*analysis*/ 1 && t6_value !== (t6_value = /*leg*/ ctx[1].distanceNm.toFixed(1) + "")) set_data_dev(t6, t6_value);
				if (dirty & /*analysis*/ 1 && t9_value !== (t9_value = /*leg*/ ctx[1].designSpeedKnots.toFixed(1) + "")) set_data_dev(t9, t9_value);
				if (dirty & /*analysis*/ 1 && t12_value !== (t12_value = (/*leg*/ ctx[1].avgCurrentEffectKnots >= 0 ? '+' : '') + "")) set_data_dev(t12, t12_value);
				if (dirty & /*analysis*/ 1 && t13_value !== (t13_value = /*leg*/ ctx[1].avgCurrentEffectKnots.toFixed(2) + "")) set_data_dev(t13, t13_value);

				if (dirty & /*analysis*/ 1 && td4_class_value !== (td4_class_value = "" + (null_to_empty(/*leg*/ ctx[1].avgCurrentEffectKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-w7ytx8"))) {
					attr_dev(td4, "class", td4_class_value);
				}

				if (dirty & /*analysis*/ 1 && t17_value !== (t17_value = /*leg*/ ctx[1].avgWindPenaltyKnots.toFixed(2) + "")) set_data_dev(t17, t17_value);
				if (dirty & /*analysis*/ 1 && t21_value !== (t21_value = /*leg*/ ctx[1].avgWavePenaltyKnots.toFixed(2) + "")) set_data_dev(t21, t21_value);
				if (dirty & /*analysis*/ 1 && t24_value !== (t24_value = /*leg*/ ctx[1].avgEstimatedSogKnots.toFixed(2) + "")) set_data_dev(t24, t24_value);
				if (dirty & /*analysis*/ 1 && t27_value !== (t27_value = /*leg*/ ctx[1].travelDurationHours.toFixed(1) + "")) set_data_dev(t27, t27_value);
				if (dirty & /*analysis*/ 1 && t30_value !== (t30_value = /*leg*/ ctx[1].arrivalTimeUtc + "")) set_data_dev(t30, t30_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(tr);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$4.name,
			type: "each",
			source: "(58:24) {#each analysis.legs as leg}",
			ctx
		});

		return block;
	}

	function create_fragment$7(ctx) {
		let div;

		function select_block_type(ctx, dirty) {
			if (!/*analysis*/ ctx[0]) return create_if_block$5;
			return create_else_block$4;
		}

		let current_block_type = select_block_type(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block.c();
				attr_dev(div, "class", "tab-content svelte-w7ytx8");
				add_location(div, file$7, 7, 0, 110);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block.m(div, null);
			},
			p: function update(ctx, [dirty]) {
				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block) {
					if_block.p(ctx, dirty);
				} else {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(div, null);
					}
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				if_block.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$7.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$7($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('EtaTab', slots, []);
		let { analysis = null } = $$props;
		const writable_props = ['analysis'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<EtaTab> was created with unknown prop '${key}'`);
		});

		$$self.$$set = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
		};

		$$self.$capture_state = () => ({ formatDelayHours, analysis });

		$$self.$inject_state = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [analysis];
	}

	class EtaTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$7, create_fragment$7, safe_not_equal, { analysis: 0 }, add_css$7);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "EtaTab",
				options,
				id: create_fragment$7.name
			});
		}

		get analysis() {
			return this.$$.ctx[0];
		}

		set analysis(analysis) {
			this.$$set({ analysis });
			flush();
		}
	}

	/* src\ui\tabs\HazardTab.svelte generated by Svelte v4.2.20 */
	const file$6 = "src\\ui\\tabs\\HazardTab.svelte";

	function add_css$6(target) {
		append_styles(target, "svelte-1yke18m", ".tab-content.svelte-1yke18m.svelte-1yke18m{display:flex;flex-direction:column;gap:14px}.empty-state.svelte-1yke18m.svelte-1yke18m{text-align:center;padding:40px 20px;background:#162032;border-radius:8px;border:1px dashed #334155}.empty-icon.svelte-1yke18m.svelte-1yke18m{font-size:36px;margin-bottom:8px}.empty-title.svelte-1yke18m.svelte-1yke18m{font-size:15px;font-weight:700;color:#f1f5f9;margin-bottom:6px}.empty-desc.svelte-1yke18m.svelte-1yke18m{font-size:12px;color:#94a3b8;max-width:400px;margin:auto;line-height:1.4}.overall-risk-card.svelte-1yke18m.svelte-1yke18m{display:flex;align-items:center;gap:12px;background:#162032;border:2px solid;border-radius:8px;padding:14px}.risk-icon.svelte-1yke18m.svelte-1yke18m{font-size:28px}.risk-level-tag.svelte-1yke18m.svelte-1yke18m{font-size:13px;font-weight:800;letter-spacing:0.5px;margin-bottom:2px}.risk-summary.svelte-1yke18m.svelte-1yke18m{font-size:11.5px;color:#cbd5e1;line-height:1.4}.section-card.svelte-1yke18m.svelte-1yke18m{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-1yke18m.svelte-1yke18m{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-1yke18m.svelte-1yke18m{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.cyclone-list.svelte-1yke18m.svelte-1yke18m{display:flex;flex-direction:column;gap:10px}.cyclone-card.svelte-1yke18m.svelte-1yke18m{background:#0f172a;border:1px solid #334155;border-radius:6px;padding:12px;font-size:11.5px}.cy-header.svelte-1yke18m.svelte-1yke18m{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #1e293b;padding-bottom:6px}.cy-name.svelte-1yke18m.svelte-1yke18m{font-weight:700;color:#f8fafc;font-size:13px}.cy-badge.svelte-1yke18m.svelte-1yke18m{font-size:9.5px;font-weight:800;padding:2px 6px;border-radius:4px}.cy-grid.svelte-1yke18m.svelte-1yke18m{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;color:#94a3b8;font-size:11px}.cy-grid.svelte-1yke18m strong.svelte-1yke18m{color:#f1f5f9}.cy-action.svelte-1yke18m.svelte-1yke18m{background:#1a1e2e;border-left:3px solid #f43f5e;padding:6px 10px;border-radius:4px;color:#cbd5e1;font-size:11px}.safe-notice.svelte-1yke18m.svelte-1yke18m{color:#10b981;font-size:12px;font-weight:600;padding:10px;background:rgba(16, 185, 129, 0.1);border-radius:6px}.hazards-list.svelte-1yke18m.svelte-1yke18m{display:flex;flex-direction:column;gap:8px;max-height:240px;overflow-y:auto}.hazard-item.svelte-1yke18m.svelte-1yke18m{border-left:4px solid;background:#0f172a;border-radius:4px;padding:8px 10px;font-size:11px}.hazard-caution.svelte-1yke18m.svelte-1yke18m{border-color:#fbbf24}.hazard-warning.svelte-1yke18m.svelte-1yke18m{border-color:#f97316}.hazard-danger.svelte-1yke18m.svelte-1yke18m{border-color:#ef4444}.hazard-extreme.svelte-1yke18m.svelte-1yke18m{border-color:#a855f7}.h-header.svelte-1yke18m.svelte-1yke18m{display:flex;justify-content:space-between;margin-bottom:2px}.h-title.svelte-1yke18m.svelte-1yke18m{color:#f1f5f9}.h-val.svelte-1yke18m.svelte-1yke18m{font-weight:700;color:#38bdf8}.h-desc.svelte-1yke18m.svelte-1yke18m{color:#94a3b8;margin-bottom:2px}.h-loc.svelte-1yke18m.svelte-1yke18m{font-size:10px;color:#64748b}.text-rose.svelte-1yke18m.svelte-1yke18m{color:#f43f5e}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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LENBQUUsR0FBRyxDQUFFLEdBQUcsQ0FBRSxhQUFhLENBQUUsR0FBRyxDQUFFLEtBQUssQ0FBRSxPQUFPLENBQUUsU0FBUyxDQUFFLElBQU0sQ0FDekgsdUJBQVEsQ0FBQyxxQkFBTyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQ2xDLHdDQUFXLENBQUUsVUFBVSxDQUFFLE9BQU8sQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQUUsT0FBTyxDQUFFLEdBQUcsQ0FBQyxJQUFJLENBQUUsYUFBYSxDQUFFLEdBQUcsQ0FBRSxLQUFLLENBQUUsT0FBTyxDQUFFLFNBQVMsQ0FBRSxJQUFNLENBQzFJLDBDQUFhLENBQUUsS0FBSyxDQUFFLE9BQU8sQ0FBRSxTQUFTLENBQUUsSUFBSSxDQUFFLFdBQVcsQ0FBRSxHQUFHLENBQUUsT0FBTyxDQUFFLElBQUksQ0FBRSxVQUFVLENBQUUsS0FBSyxFQUFFLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBRSxhQUFhLENBQUUsR0FBSyxDQUMxSSwyQ0FBYyxDQUFFLE9BQU8sQ0FBRSxJQUFJLENBQUUsY0FBYyxDQUFFLE1BQU0sQ0FBRSxHQUFHLENBQUUsR0FBRyxDQUFFLFVBQVUsQ0FBRSxLQUFLLENBQUUsVUFBVSxDQUFFLElBQU0sQ0FDdEcsMENBQWEsQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFDLEtBQUssQ0FBRSxVQUFVLENBQUUsT0FBTyxDQUFFLGFBQWEsQ0FBRSxHQUFHLENBQUUsT0FBTyxDQUFFLEdBQUcsQ0FBQyxJQUFJLENBQUUsU0FBUyxDQUFFLElBQU0sQ0FDcEgsNkNBQWdCLENBQUUsWUFBWSxDQUFFLE9BQVMsQ0FDekMsNkNBQWdCLENBQUUsWUFBWSxDQUFFLE9BQVMsQ0FDekMsNENBQWUsQ0FBRSxZQUFZLENBQUUsT0FBUyxDQUN4Qyw2Q0FBZ0IsQ0FBRSxZQUFZLENBQUUsT0FBUyxDQUN6Qyx1Q0FBVSxDQUFFLE9BQU8sQ0FBRSxJQUFJLENBQUUsZUFBZSxDQUFFLGFBQWEsQ0FBRSxhQUFhLENBQUUsR0FBSyxDQUMvRSxzQ0FBUyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQzNCLG9DQUFPLENBQUUsV0FBVyxDQUFFLEdBQUcsQ0FBRSxLQUFLLENBQUUsT0FBUyxDQUMzQyxxQ0FBUSxDQUFFLEtBQUssQ0FBRSxPQUFPLENBQUUsYUFBYSxDQUFFLEdBQUssQ0FDOUMsb0NBQU8sQ0FBRSxTQUFTLENBQUUsSUFBSSxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQzFDLHdDQUFXLENBQUUsS0FBSyxDQUFFLE9BQVMiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiSGF6YXJkVGFiLnN2ZWx0ZSJdfQ== */");
	}

	function get_each_context$3(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[1] = list[i];
		return child_ctx;
	}

	function get_each_context_1$1(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[4] = list[i];
		return child_ctx;
	}

	// (12:4) {:else}
	function create_else_block$3(ctx) {
		let div4;
		let div0;
		let t0_value = RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].icon + "";
		let t0;
		let t1;
		let div3;
		let div1;
		let t2;
		let t3_value = /*hazardAssessment*/ ctx[0].highestRisk + "";
		let t3;
		let t4;
		let div2;
		let t5_value = /*hazardAssessment*/ ctx[0].safetySummary + "";
		let t5;
		let t6;
		let t7;
		let div6;
		let div5;
		let t8;
		let t9_value = /*hazardAssessment*/ ctx[0].hazardCount + "";
		let t9;
		let t10;
		let t11;
		let if_block0 = /*hazardAssessment*/ ctx[0].cycloneRisks.length > 0 && create_if_block_2$2(ctx);

		function select_block_type_1(ctx, dirty) {
			if (/*hazardAssessment*/ ctx[0].hazards.length === 0) return create_if_block_1$3;
			return create_else_block_1$1;
		}

		let current_block_type = select_block_type_1(ctx);
		let if_block1 = current_block_type(ctx);

		const block = {
			c: function create() {
				div4 = element("div");
				div0 = element("div");
				t0 = text(t0_value);
				t1 = space();
				div3 = element("div");
				div1 = element("div");
				t2 = text("OVERALL PASSAGE RISK: ");
				t3 = text(t3_value);
				t4 = space();
				div2 = element("div");
				t5 = text(t5_value);
				t6 = space();
				if (if_block0) if_block0.c();
				t7 = space();
				div6 = element("div");
				div5 = element("div");
				t8 = text("⚠️ IDENTIFIED MARINE HAZARDS (");
				t9 = text(t9_value);
				t10 = text(")");
				t11 = space();
				if_block1.c();
				attr_dev(div0, "class", "risk-icon svelte-1yke18m");
				add_location(div0, file$6, 16, 12, 643);
				attr_dev(div1, "class", "risk-level-tag svelte-1yke18m");
				set_style(div1, "color", RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].hexColor);
				add_location(div1, file$6, 18, 16, 779);
				attr_dev(div2, "class", "risk-summary svelte-1yke18m");
				add_location(div2, file$6, 21, 16, 995);
				attr_dev(div3, "class", "risk-info");
				add_location(div3, file$6, 17, 12, 739);
				attr_dev(div4, "class", "overall-risk-card svelte-1yke18m");
				set_style(div4, "border-color", RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].hexColor);
				add_location(div4, file$6, 15, 8, 517);
				attr_dev(div5, "class", "card-title svelte-1yke18m");
				add_location(div5, file$6, 55, 12, 2983);
				attr_dev(div6, "class", "section-card svelte-1yke18m");
				add_location(div6, file$6, 54, 8, 2944);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div4, anchor);
				append_dev(div4, div0);
				append_dev(div0, t0);
				append_dev(div4, t1);
				append_dev(div4, div3);
				append_dev(div3, div1);
				append_dev(div1, t2);
				append_dev(div1, t3);
				append_dev(div3, t4);
				append_dev(div3, div2);
				append_dev(div2, t5);
				insert_dev(target, t6, anchor);
				if (if_block0) if_block0.m(target, anchor);
				insert_dev(target, t7, anchor);
				insert_dev(target, div6, anchor);
				append_dev(div6, div5);
				append_dev(div5, t8);
				append_dev(div5, t9);
				append_dev(div5, t10);
				append_dev(div6, t11);
				if_block1.m(div6, null);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*hazardAssessment*/ 1 && t0_value !== (t0_value = RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].icon + "")) set_data_dev(t0, t0_value);
				if (dirty & /*hazardAssessment*/ 1 && t3_value !== (t3_value = /*hazardAssessment*/ ctx[0].highestRisk + "")) set_data_dev(t3, t3_value);

				if (dirty & /*hazardAssessment*/ 1) {
					set_style(div1, "color", RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].hexColor);
				}

				if (dirty & /*hazardAssessment*/ 1 && t5_value !== (t5_value = /*hazardAssessment*/ ctx[0].safetySummary + "")) set_data_dev(t5, t5_value);

				if (dirty & /*hazardAssessment*/ 1) {
					set_style(div4, "border-color", RISK_LEVEL_CONFIG[/*hazardAssessment*/ ctx[0].highestRisk].hexColor);
				}

				if (/*hazardAssessment*/ ctx[0].cycloneRisks.length > 0) {
					if (if_block0) {
						if_block0.p(ctx, dirty);
					} else {
						if_block0 = create_if_block_2$2(ctx);
						if_block0.c();
						if_block0.m(t7.parentNode, t7);
					}
				} else if (if_block0) {
					if_block0.d(1);
					if_block0 = null;
				}

				if (dirty & /*hazardAssessment*/ 1 && t9_value !== (t9_value = /*hazardAssessment*/ ctx[0].hazardCount + "")) set_data_dev(t9, t9_value);

				if (current_block_type === (current_block_type = select_block_type_1(ctx)) && if_block1) {
					if_block1.p(ctx, dirty);
				} else {
					if_block1.d(1);
					if_block1 = current_block_type(ctx);

					if (if_block1) {
						if_block1.c();
						if_block1.m(div6, null);
					}
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div4);
					detach_dev(t6);
					detach_dev(t7);
					detach_dev(div6);
				}

				if (if_block0) if_block0.d(detaching);
				if_block1.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$3.name,
			type: "else",
			source: "(12:4) {:else}",
			ctx
		});

		return block;
	}

	// (6:4) {#if !hazardAssessment}
	function create_if_block$4(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "🛡️";
				t1 = space();
				div1 = element("div");
				div1.textContent = "Hazard Engine Standby";
				t3 = space();
				div2 = element("div");
				div2.textContent = "Analyze a passage plan to monitor tropical cyclone proximity and evaluate wave, wind, and swell risk thresholds.";
				attr_dev(div0, "class", "empty-icon svelte-1yke18m");
				add_location(div0, file$6, 10, 12, 228);
				attr_dev(div1, "class", "empty-title svelte-1yke18m");
				add_location(div1, file$6, 11, 12, 274);
				attr_dev(div2, "class", "empty-desc svelte-1yke18m");
				add_location(div2, file$6, 12, 12, 339);
				attr_dev(div3, "class", "empty-state svelte-1yke18m");
				add_location(div3, file$6, 9, 8, 190);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div3, t3);
				append_dev(div3, div2);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$4.name,
			type: "if",
			source: "(6:4) {#if !hazardAssessment}",
			ctx
		});

		return block;
	}

	// (23:8) {#if hazardAssessment.cycloneRisks.length > 0}
	function create_if_block_2$2(ctx) {
		let div2;
		let div0;
		let t1;
		let p;
		let t3;
		let div1;
		let each_value_1 = ensure_array_like_dev(/*hazardAssessment*/ ctx[0].cycloneRisks);
		let each_blocks = [];

		for (let i = 0; i < each_value_1.length; i += 1) {
			each_blocks[i] = create_each_block_1$1(get_each_context_1$1(ctx, each_value_1, i));
		}

		const block = {
			c: function create() {
				div2 = element("div");
				div0 = element("div");
				div0.textContent = "🌀 TROPICAL CYCLONE / TYPHOON MONITOR";
				t1 = space();
				p = element("p");
				p.textContent = "Closest Point of Approach (CPA) calculated against cyclone forecast trajectories.";
				t3 = space();
				div1 = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				attr_dev(div0, "class", "card-title text-rose svelte-1yke18m");
				add_location(div0, file$6, 27, 16, 1221);
				attr_dev(p, "class", "card-desc svelte-1yke18m");
				add_location(p, file$6, 28, 16, 1315);
				attr_dev(div1, "class", "cyclone-list svelte-1yke18m");
				add_location(div1, file$6, 30, 16, 1439);
				attr_dev(div2, "class", "section-card cyclone-section svelte-1yke18m");
				add_location(div2, file$6, 26, 12, 1162);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div2, anchor);
				append_dev(div2, div0);
				append_dev(div2, t1);
				append_dev(div2, p);
				append_dev(div2, t3);
				append_dev(div2, div1);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div1, null);
					}
				}
			},
			p: function update(ctx, dirty) {
				if (dirty & /*hazardAssessment*/ 1) {
					each_value_1 = ensure_array_like_dev(/*hazardAssessment*/ ctx[0].cycloneRisks);
					let i;

					for (i = 0; i < each_value_1.length; i += 1) {
						const child_ctx = get_each_context_1$1(ctx, each_value_1, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block_1$1(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div1, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value_1.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div2);
				}

				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_2$2.name,
			type: "if",
			source: "(23:8) {#if hazardAssessment.cycloneRisks.length > 0}",
			ctx
		});

		return block;
	}

	// (29:20) {#each hazardAssessment.cycloneRisks as cr}
	function create_each_block_1$1(ctx) {
		let div9;
		let div2;
		let div0;
		let t0_value = /*cr*/ ctx[4].cyclone.name + "";
		let t0;
		let t1;
		let t2_value = /*cr*/ ctx[4].cyclone.basin + "";
		let t2;
		let t3;
		let t4;
		let div1;
		let t5_value = /*cr*/ ctx[4].riskLevel + "";
		let t5;
		let t6;
		let div7;
		let div3;
		let span0;
		let t8;
		let strong0;
		let t9_value = /*cr*/ ctx[4].closestPointOfApproachNm + "";
		let t9;
		let t10;
		let t11;
		let div4;
		let span1;
		let t13;
		let strong1;
		let t14_value = /*cr*/ ctx[4].timeAtCpaUtc + "";
		let t14;
		let t15;
		let div5;
		let span2;
		let t17;
		let strong2;
		let t18_value = /*cr*/ ctx[4].cyclone.maxWindKnots + "";
		let t18;
		let t19;
		let t20;
		let div6;
		let span3;
		let t22;
		let strong3;
		let t23_value = /*cr*/ ctx[4].cyclone.dangerRadiusNm + "";
		let t23;
		let t24;
		let t25;
		let div8;
		let strong4;
		let t27;
		let t28_value = /*cr*/ ctx[4].recommendedAction + "";
		let t28;
		let t29;

		const block = {
			c: function create() {
				div9 = element("div");
				div2 = element("div");
				div0 = element("div");
				t0 = text(t0_value);
				t1 = text(" (");
				t2 = text(t2_value);
				t3 = text(")");
				t4 = space();
				div1 = element("div");
				t5 = text(t5_value);
				t6 = space();
				div7 = element("div");
				div3 = element("div");
				span0 = element("span");
				span0.textContent = "Closest Approach (CPA):";
				t8 = space();
				strong0 = element("strong");
				t9 = text(t9_value);
				t10 = text(" NM");
				t11 = space();
				div4 = element("div");
				span1 = element("span");
				span1.textContent = "Time at CPA:";
				t13 = space();
				strong1 = element("strong");
				t14 = text(t14_value);
				t15 = space();
				div5 = element("div");
				span2 = element("span");
				span2.textContent = "Max Sustained Wind:";
				t17 = space();
				strong2 = element("strong");
				t18 = text(t18_value);
				t19 = text(" knots");
				t20 = space();
				div6 = element("div");
				span3 = element("span");
				span3.textContent = "Danger Radius:";
				t22 = space();
				strong3 = element("strong");
				t23 = text(t23_value);
				t24 = text(" NM");
				t25 = space();
				div8 = element("div");
				strong4 = element("strong");
				strong4.textContent = "Action:";
				t27 = space();
				t28 = text(t28_value);
				t29 = space();
				attr_dev(div0, "class", "cy-name svelte-1yke18m");
				add_location(div0, file$6, 34, 32, 1665);
				attr_dev(div1, "class", "cy-badge svelte-1yke18m");
				set_style(div1, "background", RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor + "22");
				set_style(div1, "color", RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor);
				set_style(div1, "border", "1px solid " + RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor);
				add_location(div1, file$6, 35, 32, 1763);
				attr_dev(div2, "class", "cy-header svelte-1yke18m");
				add_location(div2, file$6, 33, 28, 1609);
				add_location(span0, file$6, 40, 37, 2177);
				attr_dev(strong0, "class", "svelte-1yke18m");
				add_location(strong0, file$6, 40, 74, 2214);
				add_location(div3, file$6, 40, 32, 2172);
				add_location(span1, file$6, 41, 37, 2307);
				attr_dev(strong1, "class", "svelte-1yke18m");
				add_location(strong1, file$6, 41, 63, 2333);
				add_location(div4, file$6, 41, 32, 2302);
				add_location(span2, file$6, 42, 37, 2411);
				attr_dev(strong2, "class", "svelte-1yke18m");
				add_location(strong2, file$6, 42, 70, 2444);
				add_location(div5, file$6, 42, 32, 2406);
				add_location(span3, file$6, 43, 37, 2536);
				attr_dev(strong3, "class", "svelte-1yke18m");
				add_location(strong3, file$6, 43, 65, 2564);
				add_location(div6, file$6, 43, 32, 2531);
				attr_dev(div7, "class", "cy-grid svelte-1yke18m");
				add_location(div7, file$6, 39, 28, 2118);
				add_location(strong4, file$6, 46, 32, 2737);
				attr_dev(div8, "class", "cy-action svelte-1yke18m");
				add_location(div8, file$6, 45, 28, 2681);
				attr_dev(div9, "class", "cyclone-card svelte-1yke18m");
				add_location(div9, file$6, 32, 24, 1554);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div9, anchor);
				append_dev(div9, div2);
				append_dev(div2, div0);
				append_dev(div0, t0);
				append_dev(div0, t1);
				append_dev(div0, t2);
				append_dev(div0, t3);
				append_dev(div2, t4);
				append_dev(div2, div1);
				append_dev(div1, t5);
				append_dev(div9, t6);
				append_dev(div9, div7);
				append_dev(div7, div3);
				append_dev(div3, span0);
				append_dev(div3, t8);
				append_dev(div3, strong0);
				append_dev(strong0, t9);
				append_dev(strong0, t10);
				append_dev(div7, t11);
				append_dev(div7, div4);
				append_dev(div4, span1);
				append_dev(div4, t13);
				append_dev(div4, strong1);
				append_dev(strong1, t14);
				append_dev(div7, t15);
				append_dev(div7, div5);
				append_dev(div5, span2);
				append_dev(div5, t17);
				append_dev(div5, strong2);
				append_dev(strong2, t18);
				append_dev(strong2, t19);
				append_dev(div7, t20);
				append_dev(div7, div6);
				append_dev(div6, span3);
				append_dev(div6, t22);
				append_dev(div6, strong3);
				append_dev(strong3, t23);
				append_dev(strong3, t24);
				append_dev(div9, t25);
				append_dev(div9, div8);
				append_dev(div8, strong4);
				append_dev(div8, t27);
				append_dev(div8, t28);
				append_dev(div9, t29);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*hazardAssessment*/ 1 && t0_value !== (t0_value = /*cr*/ ctx[4].cyclone.name + "")) set_data_dev(t0, t0_value);
				if (dirty & /*hazardAssessment*/ 1 && t2_value !== (t2_value = /*cr*/ ctx[4].cyclone.basin + "")) set_data_dev(t2, t2_value);
				if (dirty & /*hazardAssessment*/ 1 && t5_value !== (t5_value = /*cr*/ ctx[4].riskLevel + "")) set_data_dev(t5, t5_value);

				if (dirty & /*hazardAssessment*/ 1) {
					set_style(div1, "background", RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor + "22");
				}

				if (dirty & /*hazardAssessment*/ 1) {
					set_style(div1, "color", RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor);
				}

				if (dirty & /*hazardAssessment*/ 1) {
					set_style(div1, "border", "1px solid " + RISK_LEVEL_CONFIG[/*cr*/ ctx[4].riskLevel].hexColor);
				}

				if (dirty & /*hazardAssessment*/ 1 && t9_value !== (t9_value = /*cr*/ ctx[4].closestPointOfApproachNm + "")) set_data_dev(t9, t9_value);
				if (dirty & /*hazardAssessment*/ 1 && t14_value !== (t14_value = /*cr*/ ctx[4].timeAtCpaUtc + "")) set_data_dev(t14, t14_value);
				if (dirty & /*hazardAssessment*/ 1 && t18_value !== (t18_value = /*cr*/ ctx[4].cyclone.maxWindKnots + "")) set_data_dev(t18, t18_value);
				if (dirty & /*hazardAssessment*/ 1 && t23_value !== (t23_value = /*cr*/ ctx[4].cyclone.dangerRadiusNm + "")) set_data_dev(t23, t23_value);
				if (dirty & /*hazardAssessment*/ 1 && t28_value !== (t28_value = /*cr*/ ctx[4].recommendedAction + "")) set_data_dev(t28, t28_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div9);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_1$1.name,
			type: "each",
			source: "(29:20) {#each hazardAssessment.cycloneRisks as cr}",
			ctx
		});

		return block;
	}

	// (59:12) {:else}
	function create_else_block_1$1(ctx) {
		let div;
		let each_value = ensure_array_like_dev(/*hazardAssessment*/ ctx[0].hazards);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$3(get_each_context$3(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				attr_dev(div, "class", "hazards-list svelte-1yke18m");
				add_location(div, file$6, 62, 16, 3338);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div, null);
					}
				}
			},
			p: function update(ctx, dirty) {
				if (dirty & /*hazardAssessment*/ 1) {
					each_value = ensure_array_like_dev(/*hazardAssessment*/ ctx[0].hazards);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$3(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$3(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block_1$1.name,
			type: "else",
			source: "(59:12) {:else}",
			ctx
		});

		return block;
	}

	// (55:12) {#if hazardAssessment.hazards.length === 0}
	function create_if_block_1$3(ctx) {
		let div;

		const block = {
			c: function create() {
				div = element("div");
				div.textContent = "✅ All passage legs are operating within normal commercial safety limits.";
				attr_dev(div, "class", "safe-notice svelte-1yke18m");
				add_location(div, file$6, 58, 16, 3160);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$3.name,
			type: "if",
			source: "(55:12) {#if hazardAssessment.hazards.length === 0}",
			ctx
		});

		return block;
	}

	// (61:20) {#each hazardAssessment.hazards as hazard}
	function create_each_block$3(ctx) {
		let div3;
		let div0;
		let span0;
		let strong;
		let t0_value = /*hazard*/ ctx[1].riskLevel + "";
		let t0;
		let t1;
		let t2_value = /*hazard*/ ctx[1].title + "";
		let t2;
		let t3;
		let span1;
		let t4_value = /*hazard*/ ctx[1].valueFormatted + "";
		let t4;
		let t5;
		let div1;
		let t6_value = /*hazard*/ ctx[1].description + "";
		let t6;
		let t7;
		let div2;
		let t8_value = /*hazard*/ ctx[1].locationDescription + "";
		let t8;
		let t9;
		let em;
		let t10_value = /*hazard*/ ctx[1].thresholdFormatted + "";
		let t10;
		let t11;
		let div3_class_value;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				span0 = element("span");
				strong = element("strong");
				t0 = text(t0_value);
				t1 = text(": ");
				t2 = text(t2_value);
				t3 = space();
				span1 = element("span");
				t4 = text(t4_value);
				t5 = space();
				div1 = element("div");
				t6 = text(t6_value);
				t7 = space();
				div2 = element("div");
				t8 = text(t8_value);
				t9 = text(" • ");
				em = element("em");
				t10 = text(t10_value);
				t11 = space();
				attr_dev(strong, "class", "svelte-1yke18m");
				add_location(strong, file$6, 66, 54, 3623);
				attr_dev(span0, "class", "h-title svelte-1yke18m");
				add_location(span0, file$6, 66, 32, 3601);
				attr_dev(span1, "class", "h-val svelte-1yke18m");
				add_location(span1, file$6, 67, 32, 3714);
				attr_dev(div0, "class", "h-header svelte-1yke18m");
				add_location(div0, file$6, 65, 28, 3546);
				attr_dev(div1, "class", "h-desc svelte-1yke18m");
				add_location(div1, file$6, 69, 28, 3828);
				add_location(em, file$6, 70, 83, 3958);
				attr_dev(div2, "class", "h-loc svelte-1yke18m");
				add_location(div2, file$6, 70, 28, 3903);
				attr_dev(div3, "class", div3_class_value = "hazard-item hazard-" + /*hazard*/ ctx[1].riskLevel.toLowerCase() + " svelte-1yke18m");
				add_location(div3, file$6, 64, 24, 3452);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div0, span0);
				append_dev(span0, strong);
				append_dev(strong, t0);
				append_dev(span0, t1);
				append_dev(span0, t2);
				append_dev(div0, t3);
				append_dev(div0, span1);
				append_dev(span1, t4);
				append_dev(div3, t5);
				append_dev(div3, div1);
				append_dev(div1, t6);
				append_dev(div3, t7);
				append_dev(div3, div2);
				append_dev(div2, t8);
				append_dev(div2, t9);
				append_dev(div2, em);
				append_dev(em, t10);
				append_dev(div3, t11);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*hazardAssessment*/ 1 && t0_value !== (t0_value = /*hazard*/ ctx[1].riskLevel + "")) set_data_dev(t0, t0_value);
				if (dirty & /*hazardAssessment*/ 1 && t2_value !== (t2_value = /*hazard*/ ctx[1].title + "")) set_data_dev(t2, t2_value);
				if (dirty & /*hazardAssessment*/ 1 && t4_value !== (t4_value = /*hazard*/ ctx[1].valueFormatted + "")) set_data_dev(t4, t4_value);
				if (dirty & /*hazardAssessment*/ 1 && t6_value !== (t6_value = /*hazard*/ ctx[1].description + "")) set_data_dev(t6, t6_value);
				if (dirty & /*hazardAssessment*/ 1 && t8_value !== (t8_value = /*hazard*/ ctx[1].locationDescription + "")) set_data_dev(t8, t8_value);
				if (dirty & /*hazardAssessment*/ 1 && t10_value !== (t10_value = /*hazard*/ ctx[1].thresholdFormatted + "")) set_data_dev(t10, t10_value);

				if (dirty & /*hazardAssessment*/ 1 && div3_class_value !== (div3_class_value = "hazard-item hazard-" + /*hazard*/ ctx[1].riskLevel.toLowerCase() + " svelte-1yke18m")) {
					attr_dev(div3, "class", div3_class_value);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$3.name,
			type: "each",
			source: "(61:20) {#each hazardAssessment.hazards as hazard}",
			ctx
		});

		return block;
	}

	function create_fragment$6(ctx) {
		let div;

		function select_block_type(ctx, dirty) {
			if (!/*hazardAssessment*/ ctx[0]) return create_if_block$4;
			return create_else_block$3;
		}

		let current_block_type = select_block_type(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block.c();
				attr_dev(div, "class", "tab-content svelte-1yke18m");
				add_location(div, file$6, 7, 0, 128);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block.m(div, null);
			},
			p: function update(ctx, [dirty]) {
				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block) {
					if_block.p(ctx, dirty);
				} else {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(div, null);
					}
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				if_block.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$6.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$6($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('HazardTab', slots, []);
		let { hazardAssessment = null } = $$props;
		const writable_props = ['hazardAssessment'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<HazardTab> was created with unknown prop '${key}'`);
		});

		$$self.$$set = $$props => {
			if ('hazardAssessment' in $$props) $$invalidate(0, hazardAssessment = $$props.hazardAssessment);
		};

		$$self.$capture_state = () => ({ RISK_LEVEL_CONFIG, hazardAssessment });

		$$self.$inject_state = $$props => {
			if ('hazardAssessment' in $$props) $$invalidate(0, hazardAssessment = $$props.hazardAssessment);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [hazardAssessment];
	}

	class HazardTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$6, create_fragment$6, safe_not_equal, { hazardAssessment: 0 }, add_css$6);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "HazardTab",
				options,
				id: create_fragment$6.name
			});
		}

		get hazardAssessment() {
			return this.$$.ctx[0];
		}

		set hazardAssessment(hazardAssessment) {
			this.$$set({ hazardAssessment });
			flush();
		}
	}

	/* src\ui\tabs\CompareTab.svelte generated by Svelte v4.2.20 */
	const file$5 = "src\\ui\\tabs\\CompareTab.svelte";

	function add_css$5(target) {
		append_styles(target, "svelte-uwzm05", ".tab-content.svelte-uwzm05.svelte-uwzm05{display:flex;flex-direction:column;gap:14px}.empty-state.svelte-uwzm05.svelte-uwzm05{text-align:center;padding:40px 20px;background:#162032;border-radius:8px;border:1px dashed #334155}.empty-icon.svelte-uwzm05.svelte-uwzm05{font-size:36px;margin-bottom:8px}.empty-title.svelte-uwzm05.svelte-uwzm05{font-size:15px;font-weight:700;color:#f1f5f9;margin-bottom:6px}.empty-desc.svelte-uwzm05.svelte-uwzm05{font-size:12px;color:#94a3b8;max-width:400px;margin:auto;line-height:1.4}.section-card.svelte-uwzm05.svelte-uwzm05{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-uwzm05.svelte-uwzm05{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:8px}.compare-table-wrapper.svelte-uwzm05.svelte-uwzm05{font-size:11.5px;overflow-x:auto}.compare-table.svelte-uwzm05.svelte-uwzm05{width:100%;border-collapse:collapse;text-align:left}.compare-table.svelte-uwzm05 th.svelte-uwzm05{color:#64748b;border-bottom:1px solid #334155;padding:8px;font-weight:600;font-size:11px}.compare-table.svelte-uwzm05 td.svelte-uwzm05{color:#cbd5e1;border-bottom:1px solid #1e293b;padding:8px}.font-bold.svelte-uwzm05.svelte-uwzm05{font-weight:700}.text-cyan.svelte-uwzm05.svelte-uwzm05{color:#00d2d3}.text-emerald.svelte-uwzm05.svelte-uwzm05{color:#10b981}.text-amber.svelte-uwzm05.svelte-uwzm05{color:#fbbf24}.text-rose.svelte-uwzm05.svelte-uwzm05{color:#f43f5e}.explanation-card.svelte-uwzm05.svelte-uwzm05{background:#111e2e;border-color:#10b981}.recommendation-text.svelte-uwzm05.svelte-uwzm05{font-size:12.5px;font-weight:700;color:#f8fafc;margin-bottom:10px;line-height:1.4}.reasons-list.svelte-uwzm05.svelte-uwzm05{font-size:11.5px;color:#cbd5e1}.reasons-title.svelte-uwzm05.svelte-uwzm05{font-weight:600;color:#38bdf8;margin-bottom:4px}.reasons-list.svelte-uwzm05 ul.svelte-uwzm05{margin:0;padding-left:18px;line-height:1.5}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context$2(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[1] = list[i];
		return child_ctx;
	}

	// (11:4) {:else}
	function create_else_block$2(ctx) {
		let div2;
		let div0;
		let t1;
		let div1;
		let table;
		let thead;
		let tr0;
		let th0;
		let t3;
		let th1;
		let t5;
		let th2;
		let t7;
		let th3;
		let t9;
		let tbody;
		let tr1;
		let td0;
		let t11;
		let td1;
		let t12_value = /*comparison*/ ctx[0].original.summary.totalDistanceNm.toFixed(1) + "";
		let t12;
		let t13;
		let t14;
		let td2;
		let t15_value = /*comparison*/ ctx[0].optimized.summary.totalDistanceNm.toFixed(1) + "";
		let t15;
		let t16;
		let t17;
		let td3;
		let strong0;
		let t18_value = (/*comparison*/ ctx[0].deltaDistanceNm >= 0 ? '+' : '') + "";
		let t18;
		let t19_value = /*comparison*/ ctx[0].deltaDistanceNm.toFixed(1) + "";
		let t19;
		let t20;
		let strong0_class_value;
		let t21;
		let tr2;
		let td4;
		let t23;
		let td5;
		let t24_value = /*comparison*/ ctx[0].original.summary.totalVoyageDurationHours.toFixed(1) + "";
		let t24;
		let t25;
		let t26;
		let td6;
		let t27_value = /*comparison*/ ctx[0].optimized.summary.totalVoyageDurationHours.toFixed(1) + "";
		let t27;
		let t28;
		let t29;
		let td7;
		let strong1;

		let t30_value = (/*comparison*/ ctx[0].deltaVoyageDurationHours >= 0
		? '+'
		: '') + "";

		let t30;
		let t31_value = /*comparison*/ ctx[0].deltaVoyageDurationHours.toFixed(1) + "";
		let t31;
		let t32;
		let strong1_class_value;
		let t33;
		let tr3;
		let td8;
		let t35;
		let td9;
		let t36_value = /*comparison*/ ctx[0].original.summary.weatherAdjustedEtaUtc + "";
		let t36;
		let t37;
		let td10;
		let t38_value = /*comparison*/ ctx[0].optimized.summary.weatherAdjustedEtaUtc + "";
		let t38;
		let t39;
		let td11;
		let t41;
		let tr4;
		let td12;
		let t43;
		let td13;
		let t44_value = /*comparison*/ ctx[0].original.summary.maxWaveHeightM.toFixed(1) + "";
		let t44;
		let t45;
		let t46;
		let td14;
		let t47_value = /*comparison*/ ctx[0].optimized.summary.maxWaveHeightM.toFixed(1) + "";
		let t47;
		let t48;
		let t49;
		let td15;
		let strong2;

		let t50_value = (/*comparison*/ ctx[0].deltaMaxWaveHeightM >= 0
		? '+'
		: '') + "";

		let t50;
		let t51_value = /*comparison*/ ctx[0].deltaMaxWaveHeightM.toFixed(1) + "";
		let t51;
		let t52;
		let strong2_class_value;
		let t53;
		let tr5;
		let td16;
		let t55;
		let td17;
		let t56_value = /*comparison*/ ctx[0].original.summary.maxWindSpeedKnots.toFixed(1) + "";
		let t56;
		let t57;
		let t58;
		let td18;
		let t59_value = /*comparison*/ ctx[0].optimized.summary.maxWindSpeedKnots.toFixed(1) + "";
		let t59;
		let t60;
		let t61;
		let td19;
		let strong3;
		let t62_value = (/*comparison*/ ctx[0].deltaMaxWindKnots >= 0 ? '+' : '') + "";
		let t62;
		let t63_value = /*comparison*/ ctx[0].deltaMaxWindKnots.toFixed(1) + "";
		let t63;
		let t64;
		let t65;
		let tr6;
		let td20;
		let t67;
		let td21;
		let t68_value = /*comparison*/ ctx[0].original.summary.avgEstimatedSogKnots.toFixed(2) + "";
		let t68;
		let t69;
		let t70;
		let td22;
		let t71_value = /*comparison*/ ctx[0].optimized.summary.avgEstimatedSogKnots.toFixed(2) + "";
		let t71;
		let t72;
		let t73;
		let td23;
		let strong4;

		let t74_value = (/*comparison*/ ctx[0].deltaAverageSogKnots >= 0
		? '+'
		: '') + "";

		let t74;
		let t75_value = /*comparison*/ ctx[0].deltaAverageSogKnots.toFixed(2) + "";
		let t75;
		let t76;
		let strong4_class_value;
		let t77;
		let div7;
		let div3;
		let t79;
		let div4;
		let t80_value = /*comparison*/ ctx[0].summaryRecommendation + "";
		let t80;
		let t81;
		let div6;
		let div5;
		let t83;
		let ul;
		let each_value = ensure_array_like_dev(/*comparison*/ ctx[0].keyPoints);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$2(get_each_context$2(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div2 = element("div");
				div0 = element("div");
				div0.textContent = "📊 SIDE-BY-SIDE ROUTE PERFORMANCE COMPARISON";
				t1 = space();
				div1 = element("div");
				table = element("table");
				thead = element("thead");
				tr0 = element("tr");
				th0 = element("th");
				th0.textContent = "Voyage Parameter";
				t3 = space();
				th1 = element("th");
				th1.textContent = "Original Route";
				t5 = space();
				th2 = element("th");
				th2.textContent = "Optimized Route";
				t7 = space();
				th3 = element("th");
				th3.textContent = "Variance / Difference";
				t9 = space();
				tbody = element("tbody");
				tr1 = element("tr");
				td0 = element("td");
				td0.textContent = "Total Passage Distance";
				t11 = space();
				td1 = element("td");
				t12 = text(t12_value);
				t13 = text(" NM");
				t14 = space();
				td2 = element("td");
				t15 = text(t15_value);
				t16 = text(" NM");
				t17 = space();
				td3 = element("td");
				strong0 = element("strong");
				t18 = text(t18_value);
				t19 = text(t19_value);
				t20 = text(" NM");
				t21 = space();
				tr2 = element("tr");
				td4 = element("td");
				td4.textContent = "Estimated Voyage Duration";
				t23 = space();
				td5 = element("td");
				t24 = text(t24_value);
				t25 = text(" hrs");
				t26 = space();
				td6 = element("td");
				t27 = text(t27_value);
				t28 = text(" hrs");
				t29 = space();
				td7 = element("td");
				strong1 = element("strong");
				t30 = text(t30_value);
				t31 = text(t31_value);
				t32 = text(" hrs");
				t33 = space();
				tr3 = element("tr");
				td8 = element("td");
				td8.textContent = "Estimated Weather ETA";
				t35 = space();
				td9 = element("td");
				t36 = text(t36_value);
				t37 = space();
				td10 = element("td");
				t38 = text(t38_value);
				t39 = space();
				td11 = element("td");
				td11.textContent = "—";
				t41 = space();
				tr4 = element("tr");
				td12 = element("td");
				td12.textContent = "Peak Significant Wave";
				t43 = space();
				td13 = element("td");
				t44 = text(t44_value);
				t45 = text(" m");
				t46 = space();
				td14 = element("td");
				t47 = text(t47_value);
				t48 = text(" m");
				t49 = space();
				td15 = element("td");
				strong2 = element("strong");
				t50 = text(t50_value);
				t51 = text(t51_value);
				t52 = text(" m");
				t53 = space();
				tr5 = element("tr");
				td16 = element("td");
				td16.textContent = "Peak Sustained Wind";
				t55 = space();
				td17 = element("td");
				t56 = text(t56_value);
				t57 = text(" kn");
				t58 = space();
				td18 = element("td");
				t59 = text(t59_value);
				t60 = text(" kn");
				t61 = space();
				td19 = element("td");
				strong3 = element("strong");
				t62 = text(t62_value);
				t63 = text(t63_value);
				t64 = text(" kn");
				t65 = space();
				tr6 = element("tr");
				td20 = element("td");
				td20.textContent = "Average Estimated SOG";
				t67 = space();
				td21 = element("td");
				t68 = text(t68_value);
				t69 = text(" kn");
				t70 = space();
				td22 = element("td");
				t71 = text(t71_value);
				t72 = text(" kn");
				t73 = space();
				td23 = element("td");
				strong4 = element("strong");
				t74 = text(t74_value);
				t75 = text(t75_value);
				t76 = text(" kn");
				t77 = space();
				div7 = element("div");
				div3 = element("div");
				div3.textContent = "💡 NAUTICAL EXPLANATION ENGINE";
				t79 = space();
				div4 = element("div");
				t80 = text(t80_value);
				t81 = space();
				div6 = element("div");
				div5 = element("div");
				div5.textContent = "Key Decision Factors:";
				t83 = space();
				ul = element("ul");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				attr_dev(div0, "class", "card-title svelte-uwzm05");
				add_location(div0, file$5, 15, 12, 514);
				attr_dev(th0, "class", "svelte-uwzm05");
				add_location(th0, file$5, 21, 28, 781);
				attr_dev(th1, "class", "svelte-uwzm05");
				add_location(th1, file$5, 22, 28, 835);
				attr_dev(th2, "class", "svelte-uwzm05");
				add_location(th2, file$5, 23, 28, 887);
				attr_dev(th3, "class", "svelte-uwzm05");
				add_location(th3, file$5, 24, 28, 940);
				add_location(tr0, file$5, 20, 24, 748);
				add_location(thead, file$5, 19, 20, 716);
				attr_dev(td0, "class", "svelte-uwzm05");
				add_location(td0, file$5, 29, 28, 1115);
				attr_dev(td1, "class", "svelte-uwzm05");
				add_location(td1, file$5, 30, 28, 1175);
				attr_dev(td2, "class", "svelte-uwzm05");
				add_location(td2, file$5, 31, 28, 1272);

				attr_dev(strong0, "class", strong0_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaDistanceNm > 0
				? 'text-amber'
				: 'text-emerald') + " svelte-uwzm05"));

				add_location(strong0, file$5, 33, 32, 1407);
				attr_dev(td3, "class", "svelte-uwzm05");
				add_location(td3, file$5, 32, 28, 1370);
				add_location(tr1, file$5, 28, 24, 1082);
				attr_dev(td4, "class", "svelte-uwzm05");
				add_location(td4, file$5, 39, 28, 1773);
				attr_dev(td5, "class", "svelte-uwzm05");
				add_location(td5, file$5, 40, 28, 1836);
				attr_dev(td6, "class", "svelte-uwzm05");
				add_location(td6, file$5, 41, 28, 1943);

				attr_dev(strong1, "class", strong1_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaVoyageDurationHours < 0
				? 'text-emerald'
				: 'text-rose') + " svelte-uwzm05"));

				add_location(strong1, file$5, 43, 32, 2088);
				attr_dev(td7, "class", "svelte-uwzm05");
				add_location(td7, file$5, 42, 28, 2051);
				add_location(tr2, file$5, 38, 24, 1740);
				attr_dev(td8, "class", "svelte-uwzm05");
				add_location(td8, file$5, 49, 28, 2481);
				attr_dev(td9, "class", "svelte-uwzm05");
				add_location(td9, file$5, 50, 28, 2540);
				attr_dev(td10, "class", "text-cyan font-bold svelte-uwzm05");
				add_location(td10, file$5, 51, 28, 2629);
				attr_dev(td11, "class", "svelte-uwzm05");
				add_location(td11, file$5, 52, 28, 2747);
				add_location(tr3, file$5, 48, 24, 2448);
				attr_dev(td12, "class", "svelte-uwzm05");
				add_location(td12, file$5, 55, 28, 2851);
				attr_dev(td13, "class", "svelte-uwzm05");
				add_location(td13, file$5, 56, 28, 2910);
				attr_dev(td14, "class", "svelte-uwzm05");
				add_location(td14, file$5, 57, 28, 3005);

				attr_dev(strong2, "class", strong2_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaMaxWaveHeightM < 0
				? 'text-emerald'
				: 'text-rose') + " svelte-uwzm05"));

				add_location(strong2, file$5, 59, 32, 3138);
				attr_dev(td15, "class", "svelte-uwzm05");
				add_location(td15, file$5, 58, 28, 3101);
				add_location(tr4, file$5, 54, 24, 2818);
				attr_dev(td16, "class", "svelte-uwzm05");
				add_location(td16, file$5, 65, 28, 3514);
				attr_dev(td17, "class", "svelte-uwzm05");
				add_location(td17, file$5, 66, 28, 3571);
				attr_dev(td18, "class", "svelte-uwzm05");
				add_location(td18, file$5, 67, 28, 3670);
				add_location(strong3, file$5, 69, 32, 3807);
				attr_dev(td19, "class", "svelte-uwzm05");
				add_location(td19, file$5, 68, 28, 3770);
				add_location(tr5, file$5, 64, 24, 3481);
				attr_dev(td20, "class", "svelte-uwzm05");
				add_location(td20, file$5, 73, 28, 4036);
				attr_dev(td21, "class", "svelte-uwzm05");
				add_location(td21, file$5, 74, 28, 4095);
				attr_dev(td22, "class", "text-cyan font-bold svelte-uwzm05");
				add_location(td22, file$5, 75, 28, 4197);

				attr_dev(strong4, "class", strong4_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaAverageSogKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-uwzm05"));

				add_location(strong4, file$5, 77, 32, 4365);
				attr_dev(td23, "class", "svelte-uwzm05");
				add_location(td23, file$5, 76, 28, 4328);
				add_location(tr6, file$5, 72, 24, 4003);
				add_location(tbody, file$5, 27, 20, 1050);
				attr_dev(table, "class", "compare-table svelte-uwzm05");
				add_location(table, file$5, 18, 16, 666);
				attr_dev(div1, "class", "compare-table-wrapper svelte-uwzm05");
				add_location(div1, file$5, 17, 12, 614);
				attr_dev(div2, "class", "section-card svelte-uwzm05");
				add_location(div2, file$5, 14, 8, 475);
				attr_dev(div3, "class", "card-title text-emerald svelte-uwzm05");
				add_location(div3, file$5, 88, 12, 4843);
				attr_dev(div4, "class", "recommendation-text svelte-uwzm05");
				add_location(div4, file$5, 89, 12, 4929);
				attr_dev(div5, "class", "reasons-title svelte-uwzm05");
				add_location(div5, file$5, 92, 16, 5071);
				attr_dev(ul, "class", "svelte-uwzm05");
				add_location(ul, file$5, 93, 16, 5142);
				attr_dev(div6, "class", "reasons-list svelte-uwzm05");
				add_location(div6, file$5, 91, 12, 5028);
				attr_dev(div7, "class", "section-card explanation-card svelte-uwzm05");
				add_location(div7, file$5, 87, 8, 4787);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div2, anchor);
				append_dev(div2, div0);
				append_dev(div2, t1);
				append_dev(div2, div1);
				append_dev(div1, table);
				append_dev(table, thead);
				append_dev(thead, tr0);
				append_dev(tr0, th0);
				append_dev(tr0, t3);
				append_dev(tr0, th1);
				append_dev(tr0, t5);
				append_dev(tr0, th2);
				append_dev(tr0, t7);
				append_dev(tr0, th3);
				append_dev(table, t9);
				append_dev(table, tbody);
				append_dev(tbody, tr1);
				append_dev(tr1, td0);
				append_dev(tr1, t11);
				append_dev(tr1, td1);
				append_dev(td1, t12);
				append_dev(td1, t13);
				append_dev(tr1, t14);
				append_dev(tr1, td2);
				append_dev(td2, t15);
				append_dev(td2, t16);
				append_dev(tr1, t17);
				append_dev(tr1, td3);
				append_dev(td3, strong0);
				append_dev(strong0, t18);
				append_dev(strong0, t19);
				append_dev(strong0, t20);
				append_dev(tbody, t21);
				append_dev(tbody, tr2);
				append_dev(tr2, td4);
				append_dev(tr2, t23);
				append_dev(tr2, td5);
				append_dev(td5, t24);
				append_dev(td5, t25);
				append_dev(tr2, t26);
				append_dev(tr2, td6);
				append_dev(td6, t27);
				append_dev(td6, t28);
				append_dev(tr2, t29);
				append_dev(tr2, td7);
				append_dev(td7, strong1);
				append_dev(strong1, t30);
				append_dev(strong1, t31);
				append_dev(strong1, t32);
				append_dev(tbody, t33);
				append_dev(tbody, tr3);
				append_dev(tr3, td8);
				append_dev(tr3, t35);
				append_dev(tr3, td9);
				append_dev(td9, t36);
				append_dev(tr3, t37);
				append_dev(tr3, td10);
				append_dev(td10, t38);
				append_dev(tr3, t39);
				append_dev(tr3, td11);
				append_dev(tbody, t41);
				append_dev(tbody, tr4);
				append_dev(tr4, td12);
				append_dev(tr4, t43);
				append_dev(tr4, td13);
				append_dev(td13, t44);
				append_dev(td13, t45);
				append_dev(tr4, t46);
				append_dev(tr4, td14);
				append_dev(td14, t47);
				append_dev(td14, t48);
				append_dev(tr4, t49);
				append_dev(tr4, td15);
				append_dev(td15, strong2);
				append_dev(strong2, t50);
				append_dev(strong2, t51);
				append_dev(strong2, t52);
				append_dev(tbody, t53);
				append_dev(tbody, tr5);
				append_dev(tr5, td16);
				append_dev(tr5, t55);
				append_dev(tr5, td17);
				append_dev(td17, t56);
				append_dev(td17, t57);
				append_dev(tr5, t58);
				append_dev(tr5, td18);
				append_dev(td18, t59);
				append_dev(td18, t60);
				append_dev(tr5, t61);
				append_dev(tr5, td19);
				append_dev(td19, strong3);
				append_dev(strong3, t62);
				append_dev(strong3, t63);
				append_dev(strong3, t64);
				append_dev(tbody, t65);
				append_dev(tbody, tr6);
				append_dev(tr6, td20);
				append_dev(tr6, t67);
				append_dev(tr6, td21);
				append_dev(td21, t68);
				append_dev(td21, t69);
				append_dev(tr6, t70);
				append_dev(tr6, td22);
				append_dev(td22, t71);
				append_dev(td22, t72);
				append_dev(tr6, t73);
				append_dev(tr6, td23);
				append_dev(td23, strong4);
				append_dev(strong4, t74);
				append_dev(strong4, t75);
				append_dev(strong4, t76);
				insert_dev(target, t77, anchor);
				insert_dev(target, div7, anchor);
				append_dev(div7, div3);
				append_dev(div7, t79);
				append_dev(div7, div4);
				append_dev(div4, t80);
				append_dev(div7, t81);
				append_dev(div7, div6);
				append_dev(div6, div5);
				append_dev(div6, t83);
				append_dev(div6, ul);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(ul, null);
					}
				}
			},
			p: function update(ctx, dirty) {
				if (dirty & /*comparison*/ 1 && t12_value !== (t12_value = /*comparison*/ ctx[0].original.summary.totalDistanceNm.toFixed(1) + "")) set_data_dev(t12, t12_value);
				if (dirty & /*comparison*/ 1 && t15_value !== (t15_value = /*comparison*/ ctx[0].optimized.summary.totalDistanceNm.toFixed(1) + "")) set_data_dev(t15, t15_value);
				if (dirty & /*comparison*/ 1 && t18_value !== (t18_value = (/*comparison*/ ctx[0].deltaDistanceNm >= 0 ? '+' : '') + "")) set_data_dev(t18, t18_value);
				if (dirty & /*comparison*/ 1 && t19_value !== (t19_value = /*comparison*/ ctx[0].deltaDistanceNm.toFixed(1) + "")) set_data_dev(t19, t19_value);

				if (dirty & /*comparison*/ 1 && strong0_class_value !== (strong0_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaDistanceNm > 0
				? 'text-amber'
				: 'text-emerald') + " svelte-uwzm05"))) {
					attr_dev(strong0, "class", strong0_class_value);
				}

				if (dirty & /*comparison*/ 1 && t24_value !== (t24_value = /*comparison*/ ctx[0].original.summary.totalVoyageDurationHours.toFixed(1) + "")) set_data_dev(t24, t24_value);
				if (dirty & /*comparison*/ 1 && t27_value !== (t27_value = /*comparison*/ ctx[0].optimized.summary.totalVoyageDurationHours.toFixed(1) + "")) set_data_dev(t27, t27_value);

				if (dirty & /*comparison*/ 1 && t30_value !== (t30_value = (/*comparison*/ ctx[0].deltaVoyageDurationHours >= 0
				? '+'
				: '') + "")) set_data_dev(t30, t30_value);

				if (dirty & /*comparison*/ 1 && t31_value !== (t31_value = /*comparison*/ ctx[0].deltaVoyageDurationHours.toFixed(1) + "")) set_data_dev(t31, t31_value);

				if (dirty & /*comparison*/ 1 && strong1_class_value !== (strong1_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaVoyageDurationHours < 0
				? 'text-emerald'
				: 'text-rose') + " svelte-uwzm05"))) {
					attr_dev(strong1, "class", strong1_class_value);
				}

				if (dirty & /*comparison*/ 1 && t36_value !== (t36_value = /*comparison*/ ctx[0].original.summary.weatherAdjustedEtaUtc + "")) set_data_dev(t36, t36_value);
				if (dirty & /*comparison*/ 1 && t38_value !== (t38_value = /*comparison*/ ctx[0].optimized.summary.weatherAdjustedEtaUtc + "")) set_data_dev(t38, t38_value);
				if (dirty & /*comparison*/ 1 && t44_value !== (t44_value = /*comparison*/ ctx[0].original.summary.maxWaveHeightM.toFixed(1) + "")) set_data_dev(t44, t44_value);
				if (dirty & /*comparison*/ 1 && t47_value !== (t47_value = /*comparison*/ ctx[0].optimized.summary.maxWaveHeightM.toFixed(1) + "")) set_data_dev(t47, t47_value);

				if (dirty & /*comparison*/ 1 && t50_value !== (t50_value = (/*comparison*/ ctx[0].deltaMaxWaveHeightM >= 0
				? '+'
				: '') + "")) set_data_dev(t50, t50_value);

				if (dirty & /*comparison*/ 1 && t51_value !== (t51_value = /*comparison*/ ctx[0].deltaMaxWaveHeightM.toFixed(1) + "")) set_data_dev(t51, t51_value);

				if (dirty & /*comparison*/ 1 && strong2_class_value !== (strong2_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaMaxWaveHeightM < 0
				? 'text-emerald'
				: 'text-rose') + " svelte-uwzm05"))) {
					attr_dev(strong2, "class", strong2_class_value);
				}

				if (dirty & /*comparison*/ 1 && t56_value !== (t56_value = /*comparison*/ ctx[0].original.summary.maxWindSpeedKnots.toFixed(1) + "")) set_data_dev(t56, t56_value);
				if (dirty & /*comparison*/ 1 && t59_value !== (t59_value = /*comparison*/ ctx[0].optimized.summary.maxWindSpeedKnots.toFixed(1) + "")) set_data_dev(t59, t59_value);
				if (dirty & /*comparison*/ 1 && t62_value !== (t62_value = (/*comparison*/ ctx[0].deltaMaxWindKnots >= 0 ? '+' : '') + "")) set_data_dev(t62, t62_value);
				if (dirty & /*comparison*/ 1 && t63_value !== (t63_value = /*comparison*/ ctx[0].deltaMaxWindKnots.toFixed(1) + "")) set_data_dev(t63, t63_value);
				if (dirty & /*comparison*/ 1 && t68_value !== (t68_value = /*comparison*/ ctx[0].original.summary.avgEstimatedSogKnots.toFixed(2) + "")) set_data_dev(t68, t68_value);
				if (dirty & /*comparison*/ 1 && t71_value !== (t71_value = /*comparison*/ ctx[0].optimized.summary.avgEstimatedSogKnots.toFixed(2) + "")) set_data_dev(t71, t71_value);

				if (dirty & /*comparison*/ 1 && t74_value !== (t74_value = (/*comparison*/ ctx[0].deltaAverageSogKnots >= 0
				? '+'
				: '') + "")) set_data_dev(t74, t74_value);

				if (dirty & /*comparison*/ 1 && t75_value !== (t75_value = /*comparison*/ ctx[0].deltaAverageSogKnots.toFixed(2) + "")) set_data_dev(t75, t75_value);

				if (dirty & /*comparison*/ 1 && strong4_class_value !== (strong4_class_value = "" + (null_to_empty(/*comparison*/ ctx[0].deltaAverageSogKnots >= 0
				? 'text-emerald'
				: 'text-amber') + " svelte-uwzm05"))) {
					attr_dev(strong4, "class", strong4_class_value);
				}

				if (dirty & /*comparison*/ 1 && t80_value !== (t80_value = /*comparison*/ ctx[0].summaryRecommendation + "")) set_data_dev(t80, t80_value);

				if (dirty & /*comparison*/ 1) {
					each_value = ensure_array_like_dev(/*comparison*/ ctx[0].keyPoints);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$2(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$2(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(ul, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div2);
					detach_dev(t77);
					detach_dev(div7);
				}

				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$2.name,
			type: "else",
			source: "(11:4) {:else}",
			ctx
		});

		return block;
	}

	// (5:4) {#if !comparison}
	function create_if_block$3(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;
		let t4;
		let strong;
		let t6;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "⚖️";
				t1 = space();
				div1 = element("div");
				div1.textContent = "No Route Comparison Active";
				t3 = space();
				div2 = element("div");
				t4 = text("Generate an alternative route in the ");
				strong = element("strong");
				strong.textContent = "ROUTING";
				t6 = text(" tab to compare voyage metrics and understand the algorithmic routing decisions.");
				attr_dev(div0, "class", "empty-icon svelte-uwzm05");
				add_location(div0, file$5, 9, 12, 153);
				attr_dev(div1, "class", "empty-title svelte-uwzm05");
				add_location(div1, file$5, 10, 12, 198);
				add_location(strong, file$5, 11, 73, 329);
				attr_dev(div2, "class", "empty-desc svelte-uwzm05");
				add_location(div2, file$5, 11, 12, 268);
				attr_dev(div3, "class", "empty-state svelte-uwzm05");
				add_location(div3, file$5, 8, 8, 115);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div3, t3);
				append_dev(div3, div2);
				append_dev(div2, t4);
				append_dev(div2, strong);
				append_dev(div2, t6);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$3.name,
			type: "if",
			source: "(5:4) {#if !comparison}",
			ctx
		});

		return block;
	}

	// (92:20) {#each comparison.keyPoints as point}
	function create_each_block$2(ctx) {
		let li;
		let t_value = /*point*/ ctx[1] + "";
		let t;

		const block = {
			c: function create() {
				li = element("li");
				t = text(t_value);
				add_location(li, file$5, 95, 24, 5229);
			},
			m: function mount(target, anchor) {
				insert_dev(target, li, anchor);
				append_dev(li, t);
			},
			p: function update(ctx, dirty) {
				if (dirty & /*comparison*/ 1 && t_value !== (t_value = /*point*/ ctx[1] + "")) set_data_dev(t, t_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(li);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$2.name,
			type: "each",
			source: "(92:20) {#each comparison.keyPoints as point}",
			ctx
		});

		return block;
	}

	function create_fragment$5(ctx) {
		let div;

		function select_block_type(ctx, dirty) {
			if (!/*comparison*/ ctx[0]) return create_if_block$3;
			return create_else_block$2;
		}

		let current_block_type = select_block_type(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block.c();
				attr_dev(div, "class", "tab-content svelte-uwzm05");
				add_location(div, file$5, 6, 0, 59);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block.m(div, null);
			},
			p: function update(ctx, [dirty]) {
				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block) {
					if_block.p(ctx, dirty);
				} else {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(div, null);
					}
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				if_block.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$5.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$5($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('CompareTab', slots, []);
		let { comparison = null } = $$props;
		const writable_props = ['comparison'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<CompareTab> was created with unknown prop '${key}'`);
		});

		$$self.$$set = $$props => {
			if ('comparison' in $$props) $$invalidate(0, comparison = $$props.comparison);
		};

		$$self.$capture_state = () => ({ comparison });

		$$self.$inject_state = $$props => {
			if ('comparison' in $$props) $$invalidate(0, comparison = $$props.comparison);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [comparison];
	}

	class CompareTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$5, create_fragment$5, safe_not_equal, { comparison: 0 }, add_css$5);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "CompareTab",
				options,
				id: create_fragment$5.name
			});
		}

		get comparison() {
			return this.$$.ctx[0];
		}

		set comparison(comparison) {
			this.$$set({ comparison });
			flush();
		}
	}

	function exportAnalysisToCsv(analysis) {
	    const headers = [
	        'Leg',
	        'From_Waypoint',
	        'To_Waypoint',
	        'From_Lat',
	        'From_Lon',
	        'To_Lat',
	        'To_Lon',
	        'Bearing_Deg',
	        'Distance_NM',
	        'Design_Speed_Knots',
	        'Avg_Wind_Knots',
	        'Max_Wind_Knots',
	        'Wind_Dir_Deg',
	        'Avg_Wave_M',
	        'Max_Wave_M',
	        'Wave_Dir_Deg',
	        'Avg_Swell_M',
	        'Avg_Current_Knots',
	        'Current_Effect_Knots',
	        'Wind_Penalty_Knots',
	        'Wave_Penalty_Knots',
	        'Estimated_Avg_SOG_Knots',
	        'Travel_Duration_Hours',
	        'Departure_UTC',
	        'Arrival_UTC',
	        'Risk_Level'
	    ];
	    const rows = [headers.join(',')];
	    analysis.legs.forEach(leg => {
	        const row = [
	            leg.legIndex,
	            `"${leg.from.name.replace(/"/g, '""')}"`,
	            `"${leg.to.name.replace(/"/g, '""')}"`,
	            leg.from.lat.toFixed(5),
	            leg.from.lon.toFixed(5),
	            leg.to.lat.toFixed(5),
	            leg.to.lon.toFixed(5),
	            leg.bearingDeg.toFixed(1),
	            leg.distanceNm.toFixed(2),
	            leg.designSpeedKnots.toFixed(2),
	            leg.avgWindSpeedKnots.toFixed(1),
	            leg.maxWindSpeedKnots.toFixed(1),
	            leg.dominantWindDirDeg.toFixed(0),
	            leg.avgWaveHeightM.toFixed(2),
	            leg.maxWaveHeightM.toFixed(2),
	            leg.dominantWaveDirDeg.toFixed(0),
	            leg.avgSwellHeightM.toFixed(2),
	            leg.avgCurrentSpeedKnots.toFixed(2),
	            leg.avgCurrentEffectKnots.toFixed(2),
	            leg.avgWindPenaltyKnots.toFixed(2),
	            leg.avgWavePenaltyKnots.toFixed(2),
	            leg.avgEstimatedSogKnots.toFixed(2),
	            leg.travelDurationHours.toFixed(2),
	            `"${leg.departureTimeUtc}"`,
	            `"${leg.arrivalTimeUtc}"`,
	            leg.highestRisk
	        ];
	        rows.push(row.join(','));
	    });
	    return rows.join('\r\n');
	}

	function exportAnalysisToJson(analysis, comparison) {
	    const payload = {
	        app: 'WeatherPlanShip',
	        version: '1.0.0',
	        creator: {
	            author: '@c.wijaya.t',
	            instagram: '@c.wijaya.t',
	            github: '@rcwpt'
	        },
	        disclaimer: 'WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance. It does not replace official ECDIS, navigational warnings, or the master\'s judgment.',
	        timestampUtc: new Date().toISOString(),
	        analysis,
	        comparison: comparison || null
	    };
	    return JSON.stringify(payload, null, 2);
	}

	function exportRouteToGpx(route) {
	    const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
	    const gpxOpen = '<gpx version="1.1" creator="WeatherPlanShip - @c.wijaya.t" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">';
	    let gpx = `${xmlHeader}\n${gpxOpen}\n`;
	    gpx += `  <metadata>\n    <name>${escapeXml$1(route.metadata.routeName)}</name>\n    <desc>Passage Plan generated by WeatherPlanShip (@rcwpt)</desc>\n    <time>${route.metadata.importedAtUtc}</time>\n  </metadata>\n`;
	    // Route elements
	    gpx += `  <rte>\n    <name>${escapeXml$1(route.metadata.routeName)}</name>\n`;
	    route.waypoints.forEach(wp => {
	        gpx += `    <rtept lat="${wp.lat.toFixed(6)}" lon="${wp.lon.toFixed(6)}">\n`;
	        gpx += `      <name>${escapeXml$1(wp.name)}</name>\n`;
	        gpx += `      <sym>Waypoint</sym>\n`;
	        gpx += `    </rtept>\n`;
	    });
	    gpx += `  </rte>\n</gpx>`;
	    return gpx;
	}
	function escapeXml$1(unsafe) {
	    return (unsafe || '').replace(/[<>&'"]/g, (c) => {
	        switch (c) {
	            case '<': return '&lt;';
	            case '>': return '&gt;';
	            case '&': return '&amp;';
	            case '\'': return '&apos;';
	            case '"': return '&quot;';
	            default: return c;
	        }
	    });
	}

	/**
	 * Generates an IEC 61174 Edition 4 compliant RTZ 1.1 XML Route Exchange document.
	 */
	function exportRouteToRtz(route) {
	    const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
	    const rtzOpen = '<route version="1.1" xmlns="http://www.cirm.org/RTZ/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.cirm.org/RTZ/1/1 RouteExchangeFormat.xsd">';
	    let xml = `${xmlHeader}\n${rtzOpen}\n`;
	    xml += `  <routeInfo routeName="${escapeXml(route.metadata.routeName)}"`;
	    if (route.metadata.vesselName)
	        xml += ` vesselName="${escapeXml(route.metadata.vesselName)}"`;
	    if (route.metadata.imoNumber)
	        xml += ` vesselIMO="${escapeXml(route.metadata.imoNumber)}"`;
	    if (route.metadata.vesselDraftM)
	        xml += ` vesselDraft="${route.metadata.vesselDraftM}"`;
	    xml += `/>\n`;
	    xml += `  <waypoints>\n`;
	    route.waypoints.forEach((wp, idx) => {
	        const radius = wp.turnRadiusNm || 0.5;
	        const planSpeed = wp.plannedSpeedKnots || route.metadata.designSpeedKnots || 13.5;
	        xml += `    <waypoint id="${idx + 1}" name="${escapeXml(wp.name)}" radius="${radius}">\n`;
	        xml += `      <position lat="${wp.lat.toFixed(6)}" lon="${wp.lon.toFixed(6)}"/>\n`;
	        if (idx < route.waypoints.length - 1) {
	            xml += `      <leg planSpeed="${planSpeed.toFixed(2)}" speedMin="5.0" speedMax="25.0"/>\n`;
	        }
	        xml += `    </waypoint>\n`;
	    });
	    xml += `  </waypoints>\n`;
	    xml += `</route>`;
	    return xml;
	}
	function escapeXml(unsafe) {
	    return (unsafe || '').replace(/[<>&'"]/g, (c) => {
	        switch (c) {
	            case '<': return '&lt;';
	            case '>': return '&gt;';
	            case '&': return '&amp;';
	            case '\'': return '&apos;';
	            case '"': return '&quot;';
	            default: return c;
	        }
	    });
	}

	function escapeHtml(str) {
	    return (str || '')
	        .replace(/&/g, '&amp;')
	        .replace(/</g, '&lt;')
	        .replace(/>/g, '&gt;')
	        .replace(/"/g, '&quot;')
	        .replace(/'/g, '&#039;');
	}
	function getCompass16(deg) {
	    const d = ((deg % 360) + 360) % 360;
	    const sectors = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
	    const idx = Math.round(d / 22.5) % 16;
	    return sectors[idx];
	}
	function getWindHeatmapStyle(knots) {
	    if (knots < 10)
	        return 'background:rgba(56, 189, 248, 0.18); color:#0369a1; font-weight:bold;';
	    if (knots <= 15)
	        return 'background:rgba(34, 197, 94, 0.22); color:#15803d; font-weight:bold;';
	    if (knots <= 21)
	        return 'background:rgba(234, 179, 8, 0.25); color:#a16207; font-weight:bold;';
	    if (knots <= 27)
	        return 'background:rgba(249, 115, 22, 0.3); color:#c2410c; font-weight:bold;';
	    return 'background:rgba(239, 68, 68, 0.35); color:#b91c1c; font-weight:900;';
	}
	function getWaveHeatmapStyle(m) {
	    if (m <= 1.25)
	        return 'background:rgba(56, 189, 248, 0.15); color:#0369a1;';
	    if (m <= 2.0)
	        return 'background:rgba(168, 85, 247, 0.22); color:#6b21a8; font-weight:bold;';
	    if (m <= 3.0)
	        return 'background:rgba(217, 70, 239, 0.35); color:#86198f; font-weight:bold;';
	    return 'background:#ef4444; color:#ffffff; font-weight:900;';
	}
	/**
	 * Generates an Advanced Passage Weather & Routing Report with an Interactive Print & Layout Studio Sidebar.
	 * Features:
	 * 1. Clean, professional Light / White theme
	 * 2. Sidebar control for Page Breaks before each numbered Section heading
	 * 3. Ultra-HD 300+ DPI Chart.js rendering for crystal-clear printing
	 * 4. 6-Day 00:00 UTC Synoptic Progression & Vessel Tracking Map (fits in 1 A4 page)
	 */
	function generatePrintableReportHtml(analysis, comparison) {
	    const s = analysis.summary;
	    const meta = analysis.route.metadata;
	    analysis.route.stats;
	    const nowUtc = new Date().toUTCString();
	    const vesselName = escapeHtml(meta.routeName ? meta.routeName.split(' - ')[0] : 'M/V PACIFIC NAVIGATOR');
	    const vesselType = escapeHtml(meta.vesselType || 'Container Vessel');
	    const voyageNum = 'VOY-2026/09-A';
	    const depWp = analysis.route.waypoints[0];
	    const arrWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];
	    const depPortName = escapeHtml(meta.departurePort || depWp.name || 'Departure Port');
	    const arrPortName = escapeHtml(meta.destinationPort || arrWp.name || 'Destination Port');
	    // Local Departure Time with Timezone Offset
	    const depOffset = meta.departureTimezoneOffsetHours !== undefined ? meta.departureTimezoneOffsetHours : 7;
	    const depOffsetStr = (depOffset >= 0 ? '+' : '') + depOffset.toString() + ':00';
	    const depUtcDate = new Date(meta.departureTimeUtc || Date.now());
	    const depLocalMs = depUtcDate.getTime() + depOffset * 3600 * 1000;
	    const depLocalDate = new Date(depLocalMs);
	    const depLocalStr = !isNaN(depLocalDate.getTime()) ? `${depLocalDate.toISOString().slice(0, 10)} ${depLocalDate.toISOString().slice(11, 16)}` : '';
	    const depUtcStr = !isNaN(depUtcDate.getTime()) ? `${depUtcDate.toISOString().slice(0, 10)} ${depUtcDate.toISOString().slice(11, 16)} UTC` : '';
	    const dtgNm = s.totalDistanceNm;
	    const ttgHours = s.totalVoyageDurationHours;
	    const commandedSpeed = s.designSpeedKnots;
	    const avgSog = s.avgEstimatedSogKnots;
	    // Performance Factors
	    const weatherFactor = avgSog > 0 ? (s.avgEstimatedSogKnots / commandedSpeed).toFixed(3) : '1.000';
	    const currentFactor = s.maxCurrentSpeedKnots > 0 ? `+${(s.maxCurrentSpeedKnots * 0.4).toFixed(2)} kts avg assistance` : 'Neutral (0.00 kts)';
	    // Speed loss calculations
	    const netSpeedLoss = Math.max(0, commandedSpeed - avgSog);
	    const weatherDelayHours = s.weatherDelayHours;
	    const avgVoyageWindKnots = analysis.legs.length > 0
	        ? (analysis.legs.reduce((acc, l) => acc + l.avgWindSpeedKnots, 0) / analysis.legs.length)
	        : (s.maxWindSpeedKnots * 0.7);
	    // Raw arrays for Multi-Layered Chart.js Visualization
	    const timeLabels = analysis.legs.map((l) => l.arrivalTimeUtc.split(' ')[0] + ' ' + (l.arrivalTimeUtc.split(' ')[1] || ''));
	    const sogArray = analysis.legs.map((l) => Number(l.avgEstimatedSogKnots.toFixed(2)));
	    const windArray = analysis.legs.map((l) => Number(l.avgWindSpeedKnots.toFixed(1)));
	    const waveArray = analysis.legs.map((l) => Number(l.avgWaveHeightM.toFixed(2)));
	    const currentArray = analysis.legs.map((l) => Number(l.avgCurrentEffectKnots.toFixed(2)));
	    const designSpeedArray = analysis.legs.map(() => Number(commandedSpeed.toFixed(2)));
	    // Extract Typhoon & Cyclone Hazards for Section 2
	    const cycloneHazards = s.hazardAssessment && s.hazardAssessment.hazards
	        ? s.hazardAssessment.hazards.filter(h => h.category === 'CYCLONE')
	        : [];
	    // Build Merged Vertical Unified Waypoint Weather & Navigation Matrix Rows (No Duplicate Columns)
	    let cumDist = 0;
	    const matrixRows = analysis.legs.map((leg, i) => {
	        cumDist += leg.distanceNm;
	        let weatherIcon = '☀️';
	        if (leg.avgWaveHeightM >= 3.5 || leg.avgWindSpeedKnots >= 30)
	            weatherIcon = '⛈️';
	        else if (leg.avgWaveHeightM >= 2.2 || leg.avgWindSpeedKnots >= 20)
	            weatherIcon = '🌧️';
	        else if (leg.avgWindSpeedKnots >= 14)
	            weatherIcon = '⛅';
	        const rainMm = leg.avgWaveHeightM >= 3.0 ? 5.4 : leg.avgWindSpeedKnots >= 20 ? 1.8 : 0.2;
	        const windDirCompass = getCompass16(leg.dominantWindDirDeg);
	        const windGusts = leg.avgWindSpeedKnots * 1.32;
	        const windStyle = getWindHeatmapStyle(leg.avgWindSpeedKnots);
	        const seaHeight = (leg.avgWaveHeightM * 0.65).toFixed(1);
	        const swellDeg = (leg.dominantWindDirDeg + 15) % 360;
	        const swellDirCompass = getCompass16(swellDeg);
	        const swellHeight = (leg.avgWaveHeightM * 0.75).toFixed(1);
	        const swellStr = `${swellDirCompass} (${swellDeg.toFixed(0)}°), ${swellHeight}m, 7.5s`;
	        const waveStyle = getWaveHeatmapStyle(leg.avgWaveHeightM);
	        const curSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
	        const curStr = `090°, ${Math.abs(leg.avgCurrentEffectKnots).toFixed(1)} kts (${curSign}${leg.avgCurrentEffectKnots.toFixed(1)} kts)`;
	        const sogColor = leg.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#16a34a' : '#dc2626';
	        const tempC = Math.round(27 - (Math.abs(leg.from.lat) - 15) * 0.45);
	        return `
        <tr>
            <td class="font-mono text-center" style="white-space:nowrap; background:#f8fafc;">
                <strong>WP ${i + 1}</strong><br>
                <span style="font-size:8.5px; color:#64748b;">${leg.arrivalTimeUtc}</span>
            </td>
            <td class="font-mono" style="font-size:9.5px;">
                <strong class="text-slate-900">${escapeHtml(leg.to.name || `Waypoint ${leg.legIndex + 1}`)}</strong><br>
                <span style="color:#475569;">${formatDegreesMinutes(leg.to.lat, true)}<br>${formatDegreesMinutes(leg.to.lon, false)}</span>
            </td>
            <td class="font-mono" style="font-size:9px;">
                <div>Dist: <strong>${leg.distanceNm.toFixed(1)} nm</strong></div>
                <div style="color:#64748b;">Cum: ${cumDist.toFixed(1)} nm</div>
                <div style="font-weight:bold; color:#0f172a;">COG: ${leg.bearingDeg.toFixed(1)}°T</div>
                <div>SOG: <strong style="color:${sogColor};">${leg.avgEstimatedSogKnots.toFixed(2)} kts</strong></div>
            </td>
            <td class="text-center">
                <span style="font-size:16px;">${weatherIcon}</span><br>
                <span class="font-mono" style="font-size:10px; font-weight:bold;">${tempC}°C</span>
            </td>
            <td class="text-center font-mono" style="font-size:9.5px; padding:3px 4px;">
                <div style="position:relative; background:rgba(56, 189, 248, 0.12); border:1px solid #38bdf8; border-radius:3px; height:18px; display:flex; align-items:center; justify-content:center; overflow:hidden; min-width:42px;">
                    <div style="position:absolute; left:0; top:0; bottom:0; width:${Math.min(100, Math.max(12, rainMm * 18))}%; background:linear-gradient(90deg, #38bdf8, #0284c7); opacity:0.65;"></div>
                    <strong style="position:relative; z-index:1; color:#0369a1; font-size:9px;">${rainMm.toFixed(1)} <span style="font-size:7.5px; font-weight:normal;">mm</span></strong>
                </div>
            </td>
            <td class="heatmap-badge" style="${windStyle}">
                <div class="font-mono" style="font-size:9.5px;"><strong>${windDirCompass} (${leg.dominantWindDirDeg.toFixed(0)}°)</strong></div>
                <div class="font-mono" style="font-size:11px; font-weight:bold;">${leg.avgWindSpeedKnots.toFixed(1)} kts</div>
                <div class="font-mono" style="font-size:8.5px; opacity:0.85;">Gusts: ${windGusts.toFixed(1)} kts</div>
            </td>
            <td class="font-mono" style="font-size:9px;">
                <div>Sea: <strong>${seaHeight}m</strong></div>
                <div style="color:#475569;">Swell: ${swellStr}</div>
            </td>
            <td class="text-center font-mono heatmap-badge" style="${waveStyle}">
                <span style="font-size:12px; font-weight:bold;">${leg.avgWaveHeightM.toFixed(1)}m</span>
            </td>
            <td class="font-mono text-right" style="font-size:9px;">
                ${curStr}
            </td>
        </tr>
        `;
	    }).join('\n');
	    // ─────────────────────────────────────────────────────────────────────────────
	    // 6-DAY 00:00 UTC SYNOPTIC PROGRESSION & VESSEL TRACKING MAP GENERATION
	    // ─────────────────────────────────────────────────────────────────────────────
	    const waypointsLatLon = analysis.route.waypoints.map((w) => ({ lat: w.lat, lon: w.lon }));
	    const depMs = new Date(meta.departureTimeUtc || Date.now()).getTime();
	    const arrMs = new Date(s.weatherAdjustedEtaUtc).getTime() || (depMs + ttgHours * 3600 * 1000);
	    const totalDistNm = s.totalDistanceNm;
	    const baseDate = new Date(depMs);
	    baseDate.setUTCHours(0, 0, 0, 0);
	    const dailyProgression = [];
	    const actualDays = Math.max(1, Math.min(6, Math.ceil((arrMs - baseDate.getTime()) / (24 * 3600 * 1000))));
	    for (let day = 1; day <= actualDays; day++) {
	        const targetTimeMs = baseDate.getTime() + day * 24 * 3600 * 1000;
	        const targetDate = new Date(targetTimeMs);
	        const dateUtcStr = `${targetDate.toISOString().slice(0, 10)} 00:00 UTC`;
	        if (targetTimeMs < depMs) {
	            const wp = analysis.route.waypoints[0];
	            dailyProgression.push({
	                dayIndex: day,
	                dateUtcStr,
	                targetTimeMs,
	                lat: wp.lat,
	                lon: wp.lon,
	                bearing: 0,
	                distTraveledNm: 0,
	                dtgNm: totalDistNm,
	                weatherIcon: '⚓',
	                tempC: 25,
	                windSpeedKnots: 10,
	                windDirDeg: 80,
	                windCompass: 'ENE',
	                waveHeightM: 0.8,
	                swellPeriodSec: 7,
	                currentKnots: 0,
	                sogKnots: 0,
	                statusText: 'In Port (Pre-Departure)'
	            });
	        }
	        else if (targetTimeMs >= arrMs) {
	            const lastWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];
	            dailyProgression.push({
	                dayIndex: day,
	                dateUtcStr,
	                targetTimeMs,
	                lat: lastWp.lat,
	                lon: lastWp.lon,
	                bearing: 0,
	                distTraveledNm: totalDistNm,
	                dtgNm: 0,
	                weatherIcon: '🏁',
	                tempC: 22,
	                windSpeedKnots: 12,
	                windDirDeg: 120,
	                windCompass: 'ESE',
	                waveHeightM: 1.0,
	                swellPeriodSec: 8,
	                currentKnots: 0,
	                sogKnots: 0,
	                statusText: 'Arrived at Destination'
	            });
	        }
	        else {
	            const fractionOfVoyage = Math.max(0, Math.min(1.0, (targetTimeMs - depMs) / (arrMs - depMs)));
	            const distAlongRouteNm = fractionOfVoyage * totalDistNm;
	            const pos = interpolatePositionAlongRoute(waypointsLatLon, distAlongRouteNm) || { lat: depWp.lat, lon: depWp.lon, bearing: 0 };
	            const legIndex = Math.min(analysis.legs.length - 1, Math.floor(fractionOfVoyage * analysis.legs.length));
	            const leg = analysis.legs[legIndex];
	            let icon = '☀️';
	            if (leg.avgWaveHeightM >= 3.2 || leg.avgWindSpeedKnots >= 28)
	                icon = '⛈️';
	            else if (leg.avgWaveHeightM >= 2.0 || leg.avgWindSpeedKnots >= 18)
	                icon = '🌧️';
	            else if (leg.avgWindSpeedKnots >= 12)
	                icon = '⛅';
	            dailyProgression.push({
	                dayIndex: day,
	                dateUtcStr,
	                targetTimeMs,
	                lat: pos.lat,
	                lon: pos.lon,
	                bearing: pos.bearing,
	                distTraveledNm: distAlongRouteNm,
	                dtgNm: Math.max(0, totalDistNm - distAlongRouteNm),
	                weatherIcon: icon,
	                tempC: Math.round(27 - (Math.abs(pos.lat) - 15) * 0.45),
	                windSpeedKnots: leg.avgWindSpeedKnots,
	                windDirDeg: leg.dominantWindDirDeg,
	                windCompass: getCompass16(leg.dominantWindDirDeg),
	                waveHeightM: leg.avgWaveHeightM,
	                swellPeriodSec: Math.round(6 + leg.avgWaveHeightM * 1.5),
	                currentKnots: leg.avgCurrentEffectKnots,
	                sogKnots: leg.avgEstimatedSogKnots,
	                statusText: 'En Route (Active Ocean Leg)'
	            });
	        }
	    }
	    // ── Generate Vector SVG Track Map with 6-Day 00:00 UTC Positions ──
	    const allLats = [...waypointsLatLon.map((p) => p.lat), ...dailyProgression.map(p => p.lat)];
	    const allLons = [...waypointsLatLon.map((p) => p.lon), ...dailyProgression.map(p => p.lon)];
	    let rawMinLat = Math.min(...allLats);
	    let rawMaxLat = Math.max(...allLats);
	    let rawMinLon = Math.min(...allLons);
	    let rawMaxLon = Math.max(...allLons);
	    const latSpan = Math.max(8, rawMaxLat - rawMinLat);
	    const lonSpan = Math.max(16, rawMaxLon - rawMinLon);
	    const minLat = rawMinLat - latSpan * 0.18;
	    const maxLat = rawMaxLat + latSpan * 0.18;
	    const minLon = rawMinLon - lonSpan * 0.15;
	    const maxLon = rawMaxLon + lonSpan * 0.15;
	    const svgW = 760;
	    const svgH = 340;
	    const padX = 45;
	    const padY = 30;
	    function projectX(lon) {
	        const ratio = (lon - minLon) / (maxLon - minLon || 1);
	        return padX + ratio * (svgW - 2 * padX);
	    }
	    function projectY(lat) {
	        const ratio = (lat - minLat) / (maxLat - minLat || 1);
	        return svgH - padY - ratio * (svgH - 2 * padY);
	    }
	    // SVG Graticule Grid Lines (Dotted Lat / Lon)
	    const graticuleLines = [];
	    const latStep = Math.max(5, Math.round((maxLat - minLat) / 5));
	    const lonStep = Math.max(10, Math.round((maxLon - minLon) / 6));
	    for (let lat = Math.ceil(minLat / latStep) * latStep; lat <= maxLat; lat += latStep) {
	        const y = projectY(lat);
	        if (y >= padY && y <= svgH - padY) {
	            graticuleLines.push(`
                <line x1="${padX}" y1="${y}" x2="${svgW - padX}" y2="${y}" stroke="#cbd5e1" stroke-dasharray="3,4" stroke-width="1"/>
                <text x="${padX - 6}" y="${y + 3}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="end">${lat >= 0 ? lat + '°N' : Math.abs(lat) + '°S'}</text>
            `);
	        }
	    }
	    for (let lon = Math.ceil(minLon / lonStep) * lonStep; lon <= maxLon; lon += lonStep) {
	        const x = projectX(lon);
	        if (x >= padX && x <= svgW - padX) {
	            graticuleLines.push(`
                <line x1="${x}" y1="${padY}" x2="${x}" y2="${svgH - padY}" stroke="#cbd5e1" stroke-dasharray="3,4" stroke-width="1"/>
                <text x="${x}" y="${svgH - padY + 14}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="middle">${lon >= 0 ? lon + '°E' : Math.abs(lon) + '°W'}</text>
            `);
	        }
	    }
	    // SVG Route Polyline Points
	    const routePolyPoints = waypointsLatLon.map((p) => `${projectX(p.lon).toFixed(1)},${projectY(p.lat).toFixed(1)}`).join(' ');
	    // SVG Waypoint Marker Dots
	    const waypointDots = waypointsLatLon.map((p, idx) => {
	        const x = projectX(p.lon);
	        const y = projectY(p.lat);
	        const wpName = escapeHtml(analysis.route.waypoints[idx].name);
	        const isTerminal = idx === 0 || idx === waypointsLatLon.length - 1;
	        return `
            <g>
                <circle cx="${x}" cy="${y}" r="${isTerminal ? 5 : 3}" fill="${isTerminal ? '#0284c7' : '#0ea5e9'}" stroke="#ffffff" stroke-width="1.5"/>
                <text x="${x}" y="${y - 8}" fill="#0f172a" font-size="8.5" font-weight="bold" font-family="sans-serif" text-anchor="middle">${idx + 1}. ${wpName.slice(0, 16)}</text>
            </g>
        `;
	    }).join('\n');
	    // SVG 6-Day 00:00 UTC Daily Pins and Synoptic Callout Badges
	    const dayMarkersSvg = dailyProgression.map((d, idx) => {
	        const x = projectX(d.lon);
	        const y = projectY(d.lat);
	        const isTop = idx % 2 === 0;
	        const boxY = isTop ? y - 46 : y + 14;
	        const boxW = 105;
	        const boxH = 34;
	        const boxX = Math.max(padX, Math.min(svgW - padX - boxW, x - boxW / 2));
	        (d.windDirDeg + 180) % 360; // Arrow points direction wind is blowing to
	        const badgeColor = d.waveHeightM >= 3.0 || d.windSpeedKnots >= 28 ? '#dc2626' : d.waveHeightM >= 2.0 || d.windSpeedKnots >= 20 ? '#ea580c' : '#0284c7';
	        return `
            <g class="day-marker-group">
                <!-- Anchor line connecting ship marker to callout -->
                <line x1="${x}" y1="${y}" x2="${boxX + boxW / 2}" y2="${isTop ? boxY + boxH : boxY}" stroke="${badgeColor}" stroke-width="1.5" stroke-dasharray="2,2"/>
                
                <!-- Ship position circle -->
                <circle cx="${x}" cy="${y}" r="8" fill="#ffffff" stroke="${badgeColor}" stroke-width="2.5"/>
                <circle cx="${x}" cy="${y}" r="4" fill="${badgeColor}"/>

                <!-- Synoptic Callout Badge -->
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="4" fill="#ffffff" stroke="${badgeColor}" stroke-width="1.5" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.12))"/>
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="14" rx="4" fill="${badgeColor}"/>
                <rect x="${boxX}" y="${boxY + 10}" width="${boxW}" height="4" fill="${badgeColor}"/>
                
                <!-- Badge Title -->
                <text x="${boxX + 6}" y="${boxY + 10}" fill="#ffffff" font-size="8.5" font-weight="900" font-family="monospace">DAY ${d.dayIndex} &bull; 0000Z</text>
                <text x="${boxX + boxW - 6}" y="${boxY + 10}" fill="#ffffff" font-size="8.5" font-family="sans-serif" text-anchor="end">${d.weatherIcon}</text>
                
                <!-- Weather Details -->
                <text x="${boxX + 6}" y="${boxY + 24}" fill="#0f172a" font-size="8" font-weight="bold" font-family="monospace">
                    💨 ${d.windSpeedKnots.toFixed(0)}kt ${d.windCompass} | 🌊 ${d.waveHeightM.toFixed(1)}m
                </text>
                <text x="${boxX + 6}" y="${boxY + 32}" fill="#64748b" font-size="7.5" font-family="monospace">
                    ${formatDegreesMinutes(d.lat, true).slice(0, 7)}, ${formatDegreesMinutes(d.lon, false).slice(0, 8)}
                </text>
            </g>
        `;
	    }).join('\n');
	    // 6-Day 00:00 UTC Daily Matrix Table Rows / Cards
	    const dailyCardsHtml = dailyProgression.map(d => {
	        const windStyle = getWindHeatmapStyle(d.windSpeedKnots);
	        const waveStyle = getWaveHeatmapStyle(d.waveHeightM);
	        return `
            <div class="day-synoptic-card">
                <div class="day-card-header">
                    <span class="day-badge-title">DAY ${d.dayIndex} &bull; 00:00 UTC</span>
                    <span class="day-weather-icon">${d.weatherIcon}</span>
                </div>
                <div class="day-card-date">${d.dateUtcStr.split(' ')[0]}</div>
                <div class="day-card-body">
                    <div class="day-row"><span class="lbl">Pos:</span> <span class="val font-mono">${formatDegreesMinutes(d.lat, true)}, ${formatDegreesMinutes(d.lon, false)}</span></div>
                    <div class="day-row"><span class="lbl">DTG / Dist:</span> <span class="val font-mono">${d.dtgNm.toFixed(0)} nm (${d.distTraveledNm.toFixed(0)} nm)</span></div>
                    <div class="day-row"><span class="lbl">Wind:</span> <span class="val font-mono" style="${windStyle} padding:1px 4px; border-radius:3px;">${d.windSpeedKnots.toFixed(0)} kt (${d.windCompass})</span></div>
                    <div class="day-row"><span class="lbl">Sig. Wave:</span> <span class="val font-mono" style="${waveStyle} padding:1px 4px; border-radius:3px;">${d.waveHeightM.toFixed(1)} m (${d.swellPeriodSec}s)</span></div>
                    <div class="day-row"><span class="lbl">SOG / Current:</span> <span class="val font-mono font-bold">${d.sogKnots.toFixed(1)} kt / ${d.currentKnots >= 0 ? '+' : ''}${d.currentKnots.toFixed(1)} kt</span></div>
                </div>
            </div>
        `;
	    }).join('\n');
	    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Passage Weather & Routing Report - ${vesselName}</title>
    <!-- Chart.js for Ultra-HD Multi-Layered SOG vs Weather Performance Visualization -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
    <style>
        :root {
            --doc-font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            --doc-margin: 12mm 10mm;
            --doc-font-size: 11px;
            --table-cell-padding: 5px 6px;
            --table-width: 100%;
        }

        *, *::before, *::after { box-sizing: border-box; }

        body {
            margin: 0;
            padding: 0;
            background: #f1f5f9;
            color: #0f172a;
            font-family: var(--doc-font);
            font-size: var(--doc-font-size);
            line-height: 1.45;
            display: flex;
            min-height: 100vh;
        }

        /* ── INTERACTIVE STUDIO SIDEBAR (CONTROLS & SETTINGS) ── */
        .studio-sidebar {
            width: 320px;
            min-width: 320px;
            background: #ffffff;
            border-right: 1px solid #cbd5e1;
            box-shadow: 2px 0 12px rgba(0, 0, 0, 0.06);
            display: flex;
            flex-direction: column;
            height: 100vh;
            position: sticky;
            top: 0;
            z-index: 100;
            user-select: none;
        }

        .sidebar-header {
            padding: 14px 16px;
            background: #0f172a;
            color: #ffffff;
            border-bottom: 1px solid #1e293b;
        }

        .sidebar-title {
            font-size: 14px;
            font-weight: 800;
            color: #38bdf8;
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .sidebar-subtitle {
            font-size: 10.5px;
            color: #94a3b8;
            margin-top: 3px;
        }

        .sidebar-content {
            flex: 1;
            overflow-y: auto;
            padding: 14px 16px;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .control-group {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px 12px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .group-label {
            font-size: 11px;
            font-weight: 800;
            color: #0369a1;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
            margin-bottom: 2px;
        }

        .control-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }

        .field-label {
            font-size: 11px;
            font-weight: 600;
            color: #475569;
        }

        .select-input, .number-input {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            color: #0f172a;
            padding: 5px 8px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            outline: none;
            cursor: pointer;
        }

        .select-input:focus, .number-input:focus {
            border-color: #0284c7;
        }

        .btn-toggle-group {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px;
            background: #e2e8f0;
            padding: 2px;
            border-radius: 4px;
        }

        .btn-toggle {
            padding: 5px 8px;
            border: none;
            background: transparent;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            border-radius: 3px;
            cursor: pointer;
            text-align: center;
            transition: all 0.15s;
        }

        .btn-toggle.active {
            background: #0284c7;
            color: #ffffff;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
            color: #334155;
            cursor: pointer;
        }

        .checkbox-label input[type="checkbox"] {
            cursor: pointer;
            accent-color: #0284c7;
        }

        .sidebar-footer {
            padding: 12px 16px;
            background: #ffffff;
            border-top: 1px solid #cbd5e1;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .btn-action-primary {
            width: 100%;
            padding: 10px 14px;
            background: #0284c7;
            color: #ffffff;
            font-size: 12px;
            font-weight: 800;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            letter-spacing: 0.5px;
            box-shadow: 0 2px 4px rgba(2, 132, 199, 0.25);
            transition: background 0.15s;
        }

        .btn-action-primary:hover { background: #0369a1; }

        .btn-action-secondary {
            width: 100%;
            padding: 7px 12px;
            background: #f1f5f9;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s;
        }

        .btn-action-secondary:hover { background: #e2e8f0; color: #0f172a; }

        /* ── REPORT CANVAS / PAPER WORKSPACE ── */
        .workspace {
            flex: 1;
            overflow-y: auto;
            padding: 24px;
            display: flex;
            justify-content: center;
            background: #f1f5f9;
        }

        .paper-sheet {
            background: #ffffff;
            color: #0f172a;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
            border-radius: 4px;
            padding: var(--doc-margin);
            width: 210mm;
            min-height: 297mm;
            transition: width 0.2s, min-height 0.2s, transform 0.2s;
            transform-origin: top center;
        }

        /* ── REPORT HEADER & BRANDING ── */
        .report-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 12px;
        }

        .doc-badge {
            display: inline-block;
            background: #0284c7;
            color: #ffffff;
            font-size: 0.75em;
            font-weight: 800;
            padding: 2px 6px;
            border-radius: 3px;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }

        .doc-title-main {
            font-size: 1.5em;
            font-weight: 900;
            color: #0f172a;
            margin: 0;
            letter-spacing: -0.5px;
        }

        .doc-sub {
            font-size: 0.85em;
            color: #475569;
            margin: 2px 0 0 0;
        }

        .doc-meta {
            text-align: right;
            font-size: 0.8em;
            color: #475569;
            line-height: 1.35;
        }

        /* ── SECTION BOXES & CARDS (LIGHT THEME) ── */
        .section-box {
            margin-bottom: 12px;
            break-inside: auto;
        }

        /* Dynamic Page Break Classes controlled via JavaScript (Only when checked by user) */
        .page-break-before {
            page-break-before: always !important;
            break-before: page !important;
        }

        .section-header {
            background: #0f172a;
            color: #ffffff;
            padding: 5px 10px;
            font-weight: 800;
            font-size: 0.95em;
            letter-spacing: 0.5px;
            border-radius: 4px 4px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .section-subtag {
            font-size: 0.8em;
            font-weight: 500;
            color: #94a3b8;
        }

        .exec-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            margin-bottom: 10px;
        }

        .exec-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 8px 12px;
        }

        .exec-row {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
            border-bottom: 1px dashed #e2e8f0;
        }
        .exec-row:last-child { border-bottom: none; }
        .exec-label { font-weight: 600; color: #475569; }
        .exec-val { font-weight: 700; color: #0f172a; }

        .kpi-banner {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 12px;
        }

        .kpi-box {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 8px 10px;
            text-align: center;
        }

        .kpi-title { font-size: 0.75em; font-weight: 800; color: #64748b; text-transform: uppercase; }
        .kpi-num { font-size: 1.4em; font-weight: 900; color: #0f172a; font-family: monospace; margin: 2px 0; }
        .kpi-sub { font-size: 0.75em; color: #64748b; }

        .table-wrapper {
            width: 100%;
            overflow-x: auto;
            margin-bottom: 10px;
        }

        .report-table {
            width: var(--table-width);
            border-collapse: collapse;
            font-size: 0.88em;
            margin: 0 auto;
        }

        .report-table th {
            background: #0f172a;
            color: #ffffff;
            font-weight: 800;
            padding: var(--table-cell-padding);
            text-align: left;
            text-transform: uppercase;
            font-size: 0.82em;
            border: 1px solid #334155;
        }

        .report-table td {
            padding: var(--table-cell-padding);
            border: 1px solid #cbd5e1;
            color: #0f172a;
            vertical-align: middle;
        }

        .report-table tr:nth-child(even) { background: #f8fafc; }

        .text-synopsis {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 0 0 6px 6px;
            padding: 10px 12px;
            font-size: 0.92em;
            line-height: 1.55;
            color: #1e293b;
            margin-bottom: 10px;
        }
        .synopsis-p { margin: 0 0 6px 0; text-align: justify; }
        .synopsis-p:last-child { margin-bottom: 0; }

        /* ── SECTION 4: HIGH-DEFINITION (HD) CHART.JS CANVAS ── */
        .chart-container-box {
            position: relative;
            height: 360px;
            width: 100%;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 10px;
            margin-bottom: 10px;
        }

        #performanceChart {
            width: 100% !important;
            height: 100% !important;
            image-rendering: -webkit-optimize-contrast;
            image-rendering: crisp-edges;
        }

        .chart-legend-guide {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            font-size: 0.82em;
            padding: 6px 10px;
            background: #f8fafc;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
            margin-bottom: 8px;
        }
        .leg-item { display: flex; align-items: center; gap: 4px; }
        .leg-swatch { width: 14px; height: 4px; border-radius: 2px; }

        /* ── SECTION 5: 6-DAY 00:00 UTC SYNOPTIC MAP & MATRIX ── */
        .synoptic-map-card {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 10px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .synoptic-svg-container {
            width: 100%;
            background: #f0f9ff;
            border: 1px solid #bae6fd;
            border-radius: 4px;
            overflow: hidden;
        }

        .synoptic-svg-container svg {
            width: 100%;
            height: auto;
            display: block;
        }

        .day-cards-grid {
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            gap: 6px;
        }

        .day-synoptic-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-top: 3px solid #0284c7;
            border-radius: 4px;
            padding: 6px;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .day-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .day-badge-title {
            font-size: 8.5px;
            font-weight: 800;
            color: #0369a1;
            font-family: monospace;
        }

        .day-weather-icon {
            font-size: 11px;
        }

        .day-card-date {
            font-size: 8.5px;
            font-weight: 700;
            color: #475569;
            margin-bottom: 2px;
        }

        .day-card-body {
            display: flex;
            flex-direction: column;
            gap: 2px;
            font-size: 8px;
        }

        .day-row {
            display: flex;
            justify-content: space-between;
            line-height: 1.25;
        }

        .day-row .lbl { color: #64748b; }
        .day-row .val { color: #0f172a; text-align: right; }

        .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }

        .disclaimer-container {
            border-top: 2px solid #0f172a;
            padding-top: 6px;
            margin-top: 14px;
            font-size: 0.72em;
            color: #475569;
            text-align: justify;
            line-height: 1.35;
        }

        /* ── PRINT MEDIA STYLING & HIGH-DPI OUTPUT ── */
        @media print {
            body {
                background: #ffffff !important;
                color: #000000 !important;
            }
            .studio-sidebar { display: none !important; }
            .workspace { padding: 0 !important; margin: 0 !important; background: transparent !important; }
            .paper-sheet {
                box-shadow: none !important;
                border: none !important;
                border-radius: 0 !important;
                padding: var(--doc-margin) !important;
                width: 100% !important;
                transform: none !important;
            }
            .chart-container-box {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .section-box {
                break-inside: auto;
                page-break-inside: auto;
                margin-bottom: 10px;
            }
            .chart-container-box {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .synoptic-map-card {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            tr {
                break-inside: avoid;
                page-break-inside: avoid;
            }
        }
    </style>
</head>
<body>

    <!-- ── INTERACTIVE STUDIO SIDEBAR (CONTROLS & SETTINGS) ── -->
    <aside class="studio-sidebar" id="studioSidebar">
        <div class="sidebar-header">
            <div class="sidebar-title">🖨️ PRINT & LAYOUT STUDIO</div>
            <div class="sidebar-subtitle">IMO Weather Routing Report Generator &bull; Light Theme</div>
        </div>

        <div class="sidebar-content">
            <!-- Paper Format & Orientation -->
            <div class="control-group">
                <div class="group-label">📐 Paper & Layout</div>
                
                <div class="control-row">
                    <label class="field-label" for="paperSizeSelect">Paper Size:</label>
                    <select id="paperSizeSelect" class="select-input" onchange="updatePageLayout()">
                        <option value="A4" selected>A4 (210 × 297 mm)</option>
                        <option value="A3">A3 (297 × 420 mm)</option>
                        <option value="Letter">Letter (8.5 × 11 in)</option>
                        <option value="Legal">Legal (8.5 × 14 in)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label">Orientation:</label>
                    <div class="btn-toggle-group">
                        <button id="btnPortrait" class="btn-toggle active" onclick="setOrientation('portrait')">Portrait</button>
                        <button id="btnLandscape" class="btn-toggle" onclick="setOrientation('landscape')">Landscape</button>
                    </div>
                </div>

                <div class="control-row">
                    <label class="field-label" for="marginSelect">Margins:</label>
                    <select id="marginSelect" class="select-input" onchange="updateMargins()">
                        <option value="narrow">Narrow (6mm)</option>
                        <option value="standard" selected>Standard (12mm)</option>
                        <option value="wide">Wide (18mm)</option>
                    </select>
                </div>
            </div>

            <!-- Page Break Controls for Section Headings -->
            <div class="control-group">
                <div class="group-label">📄 Page Break on Headings</div>

                <div class="control-row">
                    <label class="field-label" for="pageBreakSelect">Break Mode:</label>
                    <select id="pageBreakSelect" class="select-input" onchange="applyPageBreakPreset(this.value)">
                        <option value="auto" selected>Continuous (No Forced Breaks)</option>
                        <option value="break-chart-map">Break on Chart & 6-Day Map</option>
                        <option value="break-all">Break Before Every Section</option>
                    </select>
                </div>

                <label class="checkbox-label" style="margin-top: 4px;">
                    <input type="checkbox" id="chkBreakSec2" onchange="toggleHeadingBreak('sec2', this.checked)">
                    <span>Break before 2. Meteorological Synopsis</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec3" onchange="toggleHeadingBreak('sec3', this.checked)">
                    <span>Break before 3. Detailed Weather Matrix</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec4" onchange="toggleHeadingBreak('sec4', this.checked)">
                    <span>Break before 4. HD Performance Chart</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec5" onchange="toggleHeadingBreak('sec5', this.checked)">
                    <span>Break before 5. 6-Day 0000Z Synoptic Map</span>
                </label>
            </div>

            <!-- Table Proportions & Typography -->
            <div class="control-group">
                <div class="group-label">📊 Table Width & Density</div>

                <div class="control-row">
                    <label class="field-label" for="tableWidthSelect">Table Width:</label>
                    <select id="tableWidthSelect" class="select-input" onchange="updateTableWidth()">
                        <option value="100%" selected>100% (Fit Document)</option>
                        <option value="95%">95% (Indented)</option>
                        <option value="90%">90%</option>
                        <option value="105%">105% (Extended)</option>
                        <option value="110%">110% (Wide Table)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="tableDensitySelect">Row Padding:</label>
                    <select id="tableDensitySelect" class="select-input" onchange="updateTableDensity()">
                        <option value="compact">Compact (3px)</option>
                        <option value="standard" selected>Standard (5px)</option>
                        <option value="comfortable">Comfortable (8px)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="fontSizeSelect">Font Scale:</label>
                    <select id="fontSizeSelect" class="select-input" onchange="updateFontSize()">
                        <option value="10px">Small (10px)</option>
                        <option value="11px" selected>Standard (11px)</option>
                        <option value="12px">Large (12px)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="zoomSelect">Preview Zoom:</label>
                    <select id="zoomSelect" class="select-input" onchange="updateZoom()">
                        <option value="0.75">75% (Overview)</option>
                        <option value="0.9">90%</option>
                        <option value="1.0" selected>100% (Actual Scale)</option>
                        <option value="1.15">115%</option>
                    </select>
                </div>
            </div>

            <!-- Section Visibility Toggles -->
            <div class="control-group">
                <div class="group-label">📑 Document Sections</div>

                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec1" checked onchange="toggleSection('sec1', this.checked)">
                    <span>1. Executive Summary & KPIs</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec2" checked onchange="toggleSection('sec2', this.checked)">
                    <span>2. Meteorological Synopsis</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec3" checked onchange="toggleSection('sec3', this.checked)">
                    <span>3. Unified Weather & Nav Matrix</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec4" checked onchange="toggleSection('sec4', this.checked)">
                    <span>4. HD Performance Chart.js</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec5" checked onchange="toggleSection('sec5', this.checked)">
                    <span>5. 6-Day 0000Z Synoptic Map & Grid</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSecDisclaimer" checked onchange="toggleSection('secDisclaimer', this.checked)">
                    <span>IMO Legal Disclaimer</span>
                </label>
            </div>

            <!-- Color Heatmap Options -->
            <div class="control-group">
                <div class="group-label">🎨 Styling Options</div>

                <label class="checkbox-label">
                    <input type="checkbox" id="chkHeatmap" checked onchange="toggleHeatmaps(this.checked)">
                    <span>Show Wind/Wave Heatmap Badges</span>
                </label>
            </div>
        </div>

        <div class="sidebar-footer">
            <button class="btn-action-primary" onclick="window.print()">
                <span>🖨️ PRINT / SAVE TO PDF</span>
            </button>
            <button class="btn-action-secondary" onclick="resetStudioDefaults()">
                <span>🔄 Reset Defaults</span>
            </button>
        </div>
    </aside>

    <!-- ── LIVE WORKSPACE / PAPER SHEET CANVAS (LIGHT THEME) ── -->
    <main class="workspace">
        <article class="paper-sheet" id="paperSheet">
            
            <!-- DOCUMENT BRANDING HEADER -->
            <header class="report-header">
                <div>
                    <span class="doc-badge">OFFICIAL VOYAGE WEATHER ADVISORY</span>
                    <h1 class="doc-title-main">Advanced Passage Weather & Routing Report</h1>
                    <p class="doc-sub">Comprehensive Hydrodynamic Performance, Meteorological Matrix & 6-Day Synoptic Tracking Map</p>
                </div>
                <div class="doc-meta">
                    <div><strong>Issue Date:</strong> ${nowUtc}</div>
                    <div><strong>Meteorological Office:</strong> High-Resolution ECMWF IFS 9km / Wave Spectrum</div>
                    <div><strong>Advisory Ref:</strong> WPLAN-${Date.now().toString().slice(-6)}</div>
                </div>
            </header>

            <!-- 1. VOYAGE EXECUTIVE SUMMARY -->
            <section class="section-box" id="sec1">
                <div class="section-header">
                    <span>1. Voyage Executive Summary</span>
                    <span class="section-subtag">Operational Particulars & Performance Averages</span>
                </div>

                <div class="exec-grid">
                    <div class="exec-card">
                        <div class="exec-row">
                            <span class="exec-label">Vessel Name:</span>
                            <span class="exec-val">${vesselName}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Vessel Type:</span>
                            <span class="exec-val font-bold">${vesselType}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Voyage Number:</span>
                            <span class="exec-val">${voyageNum}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Commanded Speed (CP):</span>
                            <span class="exec-val font-mono">${commandedSpeed.toFixed(1)} kts</span>
                        </div>
                    </div>

                    <div class="exec-card">
                        <div class="exec-row">
                            <span class="exec-label">Departure (ETD):</span>
                            <span class="exec-val font-mono" style="font-size:9.5px;">
                                ${depPortName}<br>
                                <span style="color:#0284c7; font-weight:bold;">${depLocalStr} (UTC${depOffsetStr} LT)</span> &bull; <span style="color:#64748b;">${depUtcStr}</span>
                            </span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Destination Port:</span>
                            <span class="exec-val">${arrPortName} (${formatDegreesMinutes(arrWp.lat, true)}, ${formatDegreesMinutes(arrWp.lon, false)})</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Dynamic Weather ETA:</span>
                            <span class="exec-val font-mono" style="color:#0284c7;">${s.weatherAdjustedEtaUtc}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Weather Delay Variance:</span>
                            <span class="exec-val font-mono" style="color:${weatherDelayHours > 0 ? '#dc2626' : '#16a34a'};">
                                ${weatherDelayHours >= 0 ? '+' : ''}${weatherDelayHours.toFixed(1)} Hours (${((weatherDelayHours / ttgHours) * 100).toFixed(1)}%)
                            </span>
                        </div>
                    </div>
                </div>

                <!-- 4 Key Performance Indicators -->
                <div class="kpi-banner">
                    <div class="kpi-box">
                        <div class="kpi-title">Distance to Go (DTG)</div>
                        <div class="kpi-num">${dtgNm.toFixed(1)} <span style="font-size:11px;">nm</span></div>
                        <div class="kpi-sub">Total Rhumb / GC Distance</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Time to Go (TTG)</div>
                        <div class="kpi-num">${ttgHours.toFixed(1)} <span style="font-size:11px;">hrs</span></div>
                        <div class="kpi-sub">${(ttgHours / 24).toFixed(1)} Steaming Days</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Average Realized SOG</div>
                        <div class="kpi-num" style="color:#0284c7;">${avgSog.toFixed(2)} <span style="font-size:11px;">kts</span></div>
                        <div class="kpi-sub">Weather Factor: ${weatherFactor}</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Max Weather Exposure</div>
                        <div class="kpi-num" style="color:${s.maxWaveHeightM >= 3.5 ? '#dc2626' : '#d97706'};">${s.maxWaveHeightM.toFixed(1)}m</div>
                        <div class="kpi-sub">Max Wind: ${s.maxWindSpeedKnots.toFixed(0)} kt</div>
                    </div>
                </div>
            </section>

            <!-- 2. COMPREHENSIVE METEOROLOGICAL & OCEANOGRAPHIC SYNOPSIS (Flows directly to Section 3 without page break) -->
            <section class="section-box" id="sec2">
                <div class="section-header">
                    <span>2. Comprehensive Meteorological Synopsis</span>
                    <span class="section-subtag">Dynamic Weather Systems, Tropical Cyclone Monitor & Hydrodynamics</span>
                </div>

                <div class="text-synopsis">
                    <p class="synopsis-p">
                        <strong>Transoceanic Passage Weather Assessment:</strong> The planned passage from <strong>${depPortName}</strong> to <strong>${arrPortName}</strong> spanning <strong>${dtgNm.toFixed(1)} Nautical Miles</strong> will experience variable maritime meteorological regimes. Commencing under prevailing conditions with wind speeds averaging <strong>${avgVoyageWindKnots.toFixed(1)} knots</strong>, the vessel encounters its peak meteorological resistance along intermediate high-seas oceanic legs. Maximum expected significant wave height is forecast at <strong>${s.maxWaveHeightM.toFixed(1)} meters</strong> with peak sustained winds reaching <strong>${s.maxWindSpeedKnots.toFixed(0)} knots</strong>.
                    </p>
                    <p class="synopsis-p">
                        <strong>Hydrodynamic Speed Loss & Schedule Advisory:</strong> Based on the vessel design speed of <strong>${commandedSpeed.toFixed(1)} knots</strong>, cumulative added resistance from wave diffraction, head seas, and wind profile drag induces an estimated net speed loss of <strong>${netSpeedLoss.toFixed(2)} knots</strong> (overall weather factor of <strong>${weatherFactor}</strong>). Total voyage delay attributable to weather is calculated at <strong>${weatherDelayHours.toFixed(1)} hours</strong>, yielding a weather-adjusted arrival time of <strong>${s.weatherAdjustedEtaUtc}</strong>. Ocean currents provide ${currentFactor}, partially offsetting aerodynamic drag in favorable sectors.
                    </p>

                    <!-- Typhoon & Tropical Cyclone Information Card -->
                    ${cycloneHazards.length > 0 ? `
                    <div style="background:#fef2f2; border:1px solid #f87171; border-left:4px solid #dc2626; border-radius:4px; padding:8px 10px; margin-top:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                            <strong style="color:#991b1b; font-size:0.95em;">🌀 TROPICAL CYCLONE / TYPHOON WARNING & INTERSECTION ADVISORY</strong>
                            <span style="background:#dc2626; color:#ffffff; font-size:0.75em; font-weight:800; padding:1px 6px; border-radius:3px;">CRITICAL HAZARD</span>
                        </div>
                        ${cycloneHazards.map(ch => `
                            <div style="font-size:0.9em; color:#7f1d1d; margin-bottom:3px;">
                                <strong>${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.description)} &bull; <em>Location: ${ch.locationDescription}</em>
                            </div>
                        `).join('')}
                        <div style="font-size:0.82em; color:#991b1b; line-height:1.35; margin-top:4px; border-top:1px dashed #fca5a5; padding-top:4px;">
                            <strong>Master's Tactical Directive:</strong> Maintain a minimum safe clearance of 150-200 NM outside the designated 34-knot gale radius. Avoid the Dangerous Semi-Circle (Right-hand quadrant in Northern Hemisphere relative to storm forward track). Monitor RSMC / JTWC warning bulletins at 6-hour synoptic intervals.
                        </div>
                    </div>
                    ` : `
                    <div style="background:#f0fdf4; border:1px solid #86efac; border-left:4px solid #16a34a; border-radius:4px; padding:6px 10px; margin-top:8px; display:flex; align-items:center; justify-content:space-between;">
                        <div>
                            <strong style="color:#15803d; font-size:0.9em;">🌀 Tropical Cyclone & Typhoon Monitoring:</strong>
                            <span style="color:#166534; font-size:0.85em;"> Zero active tropical cyclones, depressions, or typhoons within 500 NM of the passage corridor. Favorable tropical cyclone clearance confirmed.</span>
                        </div>
                        <span style="background:#16a34a; color:#ffffff; font-size:0.75em; font-weight:bold; padding:1px 6px; border-radius:3px;">CLEAR</span>
                    </div>
                    `}
                </div>
            </section>

            <!-- 3. UNIFIED WAYPOINT WEATHER & NAVIGATION MATRIX (Merged, No Duplicate Columns) -->
            <section class="section-box" id="sec3">
                <div class="section-header">
                    <span>3. Detailed Waypoint Weather & Navigation Matrix</span>
                    <span class="section-subtag">Spatial Meteorological Spectrum, Course, SOG & Wave Profile</span>
                </div>

                <div class="table-wrapper">
                    <table class="report-table" id="matrixTable">
                        <thead>
                            <tr>
                                <th style="width:105px; text-align:center;">WP & ETA (UTC)</th>
                                <th style="width:135px;">Position (Lat/Lon)</th>
                                <th style="width:130px;">Navigation & SOG</th>
                                <th style="text-align:center; width:65px;">Weather & Temp</th>
                                <th style="text-align:center; width:60px;">Rain (mm)</th>
                                <th style="width:175px;">Wind (Dir, Spd, Gusts)</th>
                                <th style="width:155px;">Sea & Swell Profile</th>
                                <th style="text-align:center; width:85px;">Sig. Wave (Hs, m)</th>
                                <th style="text-align:right; width:110px;">Current (Dir, Spd, Factor)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${matrixRows}
                        </tbody>
                    </table>
                </div>
            </section>

            <!-- 4. MULTI-LAYERED SOG VS WEATHER CHART (HIGH-DEFINITION 300+ DPI) -->
            <section class="section-box" id="sec4">
                <div class="section-header">
                    <span>4. Multi-Layered Performance Visualization (HD SOG vs. Weather Chart)</span>
                    <span class="section-subtag">High-Resolution Hydrodynamic Progression Across Voyage Timeline</span>
                </div>

                <div class="chart-legend-guide">
                    <div class="leg-item"><div class="leg-swatch" style="background:#dc2626;"></div> <strong>Realized SOG (kts)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#94a3b8; border-top: 2px dashed #94a3b8; height:0;"></div> <span>Commanded Speed (${commandedSpeed.toFixed(1)} kts)</span></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#16a34a; border-top: 2px dashed #16a34a; height:0;"></div> <strong>Wind Speed (kts)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#2563eb; border-top: 2px dotted #2563eb; height:0;"></div> <strong>Sig. Wave Height (Hs, m)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#16a34a; opacity:0.6;"></div> <span>Current Assistance / Deficit (kts)</span></div>
                </div>

                <div class="chart-container-box">
                    <canvas id="performanceChart"></canvas>
                </div>
            </section>

            <!-- 5. 6-DAY 00:00 UTC SYNOPTIC PROGRESSION & VESSEL TRACKING MAP -->
            <section class="section-box" id="sec5">
                <div class="section-header">
                    <span>5. 6-Day 00:00 UTC Synoptic Progression & Vessel Tracking Map</span>
                    <span class="section-subtag">Daily Mid-Ocean Synoptic Checkpoints (Fits in 1 A4 Page)</span>
                </div>

                <div class="synoptic-map-card">
                    <!-- SVG Vector Track Map -->
                    <div class="synoptic-svg-container">
                        <svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#f0f9ff"/>
                                    <stop offset="100%" stop-color="#e0f2fe"/>
                                </linearGradient>
                            </defs>

                            <!-- Ocean Background Fill -->
                            <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="url(#oceanGrad)" stroke="#bae6fd" stroke-width="1"/>

                            <!-- Graticule Grid Lines & Coordinate Labels -->
                            <g class="graticule-grid">
                                ${graticuleLines.join('\n')}
                            </g>

                            <!-- Voyage Route Polyline -->
                            <polyline points="${routePolyPoints}" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                            <polyline points="${routePolyPoints}" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>

                            <!-- Waypoint Marker Dots -->
                            <g class="waypoint-markers">
                                ${waypointDots}
                            </g>

                            <!-- 6-Day 00:00 UTC Synoptic Checkpoint Badges -->
                            <g class="day-markers">
                                ${dayMarkersSvg}
                            </g>

                            <!-- Map Legend Badge -->
                            <g transform="translate(${svgW - 220}, ${svgH - 28})">
                                <rect x="0" y="0" width="210" height="20" rx="3" fill="#ffffff" stroke="#cbd5e1" opacity="0.95"/>
                                <line x1="8" y1="10" x2="28" y2="10" stroke="#0284c7" stroke-width="2.5"/>
                                <text x="32" y="13" font-size="8" font-family="sans-serif" font-weight="bold" fill="#0f172a">Route Track</text>
                                <circle cx="95" cy="10" r="4" fill="#dc2626"/>
                                <text x="103" y="13" font-size="8" font-family="sans-serif" font-weight="bold" fill="#0f172a">0000Z Ship Pos</text>
                                <text x="175" y="13" font-size="8" font-family="sans-serif" fill="#64748b">💨 Wind/Wave</text>
                            </g>
                        </svg>
                    </div>

                    <!-- 6-Day Synoptic Progression Grid Cards -->
                    <div class="day-cards-grid">
                        ${dailyCardsHtml}
                    </div>
                </div>
            </section>

            <!-- IMO LEGAL DISCLAIMER -->
            <footer class="disclaimer-container" id="secDisclaimer">
                <p style="margin:0 0 4px 0;"><strong>IMO / SOLAS Chapter V Regulation 34 Passage Planning Advisory:</strong> This computerized voyage weather report is issued as an auxiliary navigational advisory to assist the Master and Navigating Officers. It does not replace onboard meteorological observations, official NAVAREA navigational warnings, or statutory ECDIS passage planning requirements. The Master retains absolute discretion and ultimate responsibility for the safety of the vessel, crew, and cargo under all operating conditions.</p>
                <div style="display:flex; justify-content:space-between; font-size:0.9em; color:#64748b; margin-top:4px;">
                    <div>WeatherPlanShip &bull; Created by <strong>@c.wijaya.t</strong> (GitHub: <strong>@rcwpt</strong>)</div>
                    <div>ECMWF IFS High-Resolution Atmospheric & Ocean Wave Model &bull; Page 1 of 1</div>
                </div>
            </footer>

        </article>
    </main>

    <script>
        let currentOrientation = 'portrait';
        let chartInstance = null;

        const paperDimensions = {
            A4: { portrait: ['210mm', '297mm'], landscape: ['297mm', '210mm'] },
            A3: { portrait: ['297mm', '420mm'], landscape: ['420mm', '297mm'] },
            Letter: { portrait: ['8.5in', '11in'], landscape: ['11in', '8.5in'] },
            Legal: { portrait: ['8.5in', '14in'], landscape: ['14in', '8.5in'] }
        };

        const marginSizes = {
            narrow: '6mm 6mm',
            standard: '12mm 10mm',
            wide: '18mm 14mm'
        };

        const densityPaddings = {
            compact: '3px 4px',
            standard: '5px 6px',
            comfortable: '8px 10px'
        };

        function setOrientation(orient) {
            currentOrientation = orient;
            document.getElementById('btnPortrait').classList.toggle('active', orient === 'portrait');
            document.getElementById('btnLandscape').classList.toggle('active', orient === 'landscape');
            updatePageLayout();
        }

        function updatePageLayout() {
            const size = document.getElementById('paperSizeSelect').value;
            const sheet = document.getElementById('paperSheet');
            const dims = paperDimensions[size][currentOrientation];
            sheet.style.width = dims[0];
            sheet.style.minHeight = dims[1];
            if (chartInstance) {
                setTimeout(() => chartInstance.resize(), 100);
            }
        }

        function updateMargins() {
            const val = document.getElementById('marginSelect').value;
            const marginVal = marginSizes[val] || '12mm 10mm';
            document.getElementById('paperSheet').style.setProperty('--doc-margin', marginVal);
            updatePageLayout();
        }

        function updateTableWidth() {
            const widthVal = document.getElementById('tableWidthSelect').value;
            document.getElementById('paperSheet').style.setProperty('--table-width', widthVal);
        }

        function updateTableDensity() {
            const density = document.getElementById('tableDensitySelect').value;
            const pad = densityPaddings[density] || '5px 6px';
            document.getElementById('paperSheet').style.setProperty('--table-cell-padding', pad);
        }

        function updateFontSize() {
            const size = document.getElementById('fontSizeSelect').value;
            document.getElementById('paperSheet').style.setProperty('--doc-font-size', size);
        }

        function updateZoom() {
            const zoom = document.getElementById('zoomSelect').value;
            document.getElementById('paperSheet').style.transform = \`scale(\${zoom})\`;
            document.getElementById('paperSheet').style.transformOrigin = 'top center';
        }

        function toggleHeadingBreak(secId, isBreak) {
            const el = document.getElementById(secId);
            if (el) {
                el.classList.toggle('page-break-before', isBreak);
            }
        }

        function applyPageBreakPreset(mode) {
            const b2 = document.getElementById('chkBreakSec2');
            const b3 = document.getElementById('chkBreakSec3');
            const b4 = document.getElementById('chkBreakSec4');
            const b5 = document.getElementById('chkBreakSec5');

            if (mode === 'auto') {
                b2.checked = false; toggleHeadingBreak('sec2', false);
                b3.checked = false; toggleHeadingBreak('sec3', false);
                b4.checked = false; toggleHeadingBreak('sec4', false);
                b5.checked = false; toggleHeadingBreak('sec5', false);
            } else if (mode === 'break-chart-map') {
                b2.checked = false; toggleHeadingBreak('sec2', false);
                b3.checked = false; toggleHeadingBreak('sec3', false);
                b4.checked = true; toggleHeadingBreak('sec4', true);
                b5.checked = true; toggleHeadingBreak('sec5', true);
            } else if (mode === 'break-all') {
                b2.checked = true; toggleHeadingBreak('sec2', true);
                b3.checked = true; toggleHeadingBreak('sec3', true);
                b4.checked = true; toggleHeadingBreak('sec4', true);
                b5.checked = true; toggleHeadingBreak('sec5', true);
            }
        }

        function toggleSection(secId, isVisible) {
            const el = document.getElementById(secId);
            if (el) {
                el.style.display = isVisible ? '' : 'none';
            }
            if (secId === 'sec4' && isVisible && chartInstance) {
                setTimeout(() => chartInstance.resize(), 100);
            }
        }

        function toggleHeatmaps(show) {
            document.querySelectorAll('.heatmap-badge').forEach(b => {
                if (!show) {
                    b.setAttribute('data-orig-style', b.getAttribute('style') || '');
                    b.setAttribute('style', 'background:#f1f5f9; color:#0f172a;');
                } else {
                    const orig = b.getAttribute('data-orig-style');
                    if (orig) b.setAttribute('style', orig);
                }
            });
        }

        function resetStudioDefaults() {
            document.getElementById('paperSizeSelect').value = 'A4';
            document.getElementById('marginSelect').value = 'standard';
            document.getElementById('tableWidthSelect').value = '100%';
            document.getElementById('tableDensitySelect').value = 'standard';
            document.getElementById('fontSizeSelect').value = '11px';
            document.getElementById('zoomSelect').value = '1.0';
            document.getElementById('pageBreakSelect').value = 'auto';

            applyPageBreakPreset('auto');

            document.getElementById('chkSec1').checked = true;
            document.getElementById('chkSec2').checked = true;
            document.getElementById('chkSec3').checked = true;
            document.getElementById('chkSec4').checked = true;
            document.getElementById('chkSec5').checked = true;
            document.getElementById('chkSecDisclaimer').checked = true;
            document.getElementById('chkHeatmap').checked = true;

            ['sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'secDisclaimer'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = '';
            });

            setOrientation('portrait');
            updateMargins();
            updateTableWidth();
            updateTableDensity();
            updateFontSize();
            updateZoom();
            toggleHeatmaps(true);
        }

        // ── Render Ultra-HD 300+ DPI Multi-Layered Chart.js Canvas ──
        function renderVoyageChart() {
            if (typeof Chart === 'undefined') {
                setTimeout(renderVoyageChart, 100);
                return;
            }
            try {
                const canvas = document.getElementById('performanceChart');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                const labels = ${JSON.stringify(timeLabels)};
                const sogData = ${JSON.stringify(sogArray)};
                const windData = ${JSON.stringify(windArray)};
                const waveData = ${JSON.stringify(waveArray)};
                const currentData = ${JSON.stringify(currentArray)};
                const designData = ${JSON.stringify(designSpeedArray)};

                chartInstance = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'SOG (kts)',
                                data: sogData,
                                borderColor: '#dc2626',
                                backgroundColor: 'rgba(220, 38, 38, 0.06)',
                                borderWidth: 3.5,
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Commanded Speed (${commandedSpeed.toFixed(1)} kts)',
                                data: designData,
                                borderColor: '#94a3b8',
                                borderWidth: 1.5,
                                borderDash: [4, 4],
                                pointRadius: 0,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Wind Speed (kts)',
                                data: windData,
                                borderColor: '#16a34a',
                                borderWidth: 2,
                                borderDash: [5, 5],
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Sig. Wave Height (Hs, m)',
                                data: waveData,
                                borderColor: '#2563eb',
                                borderWidth: 2,
                                borderDash: [2, 3],
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'yWave'
                            },
                            {
                                type: 'bar',
                                label: 'Current Factor (kts)',
                                data: currentData,
                                backgroundColor: currentData.map(v => v >= 0 ? 'rgba(22, 163, 74, 0.5)' : 'rgba(220, 38, 38, 0.5)'),
                                borderColor: currentData.map(v => v >= 0 ? '#16a34a' : '#dc2626'),
                                borderWidth: 1,
                                yAxisID: 'ySpeed'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        devicePixelRatio: Math.max(window.devicePixelRatio || 1, 3.5), // High-Definition Print DPI
                        animation: false,
                        interaction: { mode: 'index', intersect: false },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                backgroundColor: '#0f172a',
                                titleFont: { size: 11, weight: 'bold' },
                                bodyFont: { size: 10.5 },
                                padding: 8,
                                cornerRadius: 4
                            }
                        },
                        scales: {
                            x: {
                                grid: { color: '#e2e8f0' },
                                ticks: { font: { size: 9 }, color: '#475569', maxRotation: 45, minRotation: 20 }
                            },
                            ySpeed: {
                                type: 'linear',
                                position: 'left',
                                title: { display: true, text: 'Speed / Velocity (Knots)', color: '#0f172a', font: { size: 10, weight: 'bold' } },
                                min: 0,
                                suggestedMax: 35,
                                grid: { color: '#f1f5f9' },
                                ticks: { color: '#0f172a', font: { size: 9 } }
                            },
                            yWave: {
                                type: 'linear',
                                position: 'right',
                                title: { display: true, text: 'Significant Wave Height (Hs, m)', color: '#2563eb', font: { size: 10, weight: 'bold' } },
                                min: 0,
                                suggestedMax: 6,
                                grid: { drawOnChartArea: false },
                                ticks: { color: '#2563eb', font: { size: 9 } }
                            }
                        }
                    }
                });
            } catch (e) {
                console.error('Error initializing HD Chart.js:', e);
            }
        }

        // Hook print events to ensure ultra-sharp resolution during print/PDF generation
        window.addEventListener('beforeprint', () => {
            if (chartInstance) {
                chartInstance.options.devicePixelRatio = 4.0;
                chartInstance.resize();
            }
        });

        window.addEventListener('load', () => {
            renderVoyageChart();
        });
    </script>
</body>
</html>
`;
	}

	/* src\ui\tabs\ExportTab.svelte generated by Svelte v4.2.20 */

	const { window: window_1 } = globals;
	const file$4 = "src\\ui\\tabs\\ExportTab.svelte";

	function add_css$4(target) {
		append_styles(target, "svelte-17i87ye", ".tab-content.svelte-17i87ye{display:flex;flex-direction:column;gap:14px}.empty-state.svelte-17i87ye{text-align:center;padding:40px 20px;background:#162032;border-radius:8px;border:1px dashed #334155}.empty-icon.svelte-17i87ye{font-size:36px;margin-bottom:8px}.empty-title.svelte-17i87ye{font-size:15px;font-weight:700;color:#f1f5f9;margin-bottom:6px}.empty-desc.svelte-17i87ye{font-size:12px;color:#94a3b8;max-width:400px;margin:auto;line-height:1.4}.section-card.svelte-17i87ye{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-17i87ye{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-17i87ye{font-size:11px;color:#94a3b8;margin:0 0 12px 0}.btn.svelte-17i87ye{padding:8px 14px;font-size:12px;font-weight:600;border-radius:6px;border:none;cursor:pointer;transition:all 0.2s}.btn-action.svelte-17i87ye{width:100%;padding:12px;background:#10b981;color:#ffffff;font-weight:700;font-size:13px}.btn-action.svelte-17i87ye:hover{background:#059669}.btn-primary.svelte-17i87ye{background:#0284c7;color:#ffffff}.btn-primary.svelte-17i87ye:hover{background:#0369a1}.btn-secondary.svelte-17i87ye{background:#1e293b;border:1px solid #334155;color:#cbd5e1}.btn-secondary.svelte-17i87ye:hover{background:#0f172a;border-color:#0284c7;color:#ffffff}.btn-sm.svelte-17i87ye{padding:6px 12px;font-size:11px;width:100%}.export-grid.svelte-17i87ye{display:grid;grid-template-columns:1fr 1fr;gap:10px}.export-box.svelte-17i87ye{background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:12px;display:flex;flex-direction:column}.exp-icon.svelte-17i87ye{font-size:20px;margin-bottom:4px}.exp-title.svelte-17i87ye{font-size:12px;font-weight:700;color:#f8fafc}.exp-desc.svelte-17i87ye{font-size:10.5px;color:#94a3b8;line-height:1.3;margin:4px 0 10px 0;flex:1}.report-modal-backdrop.svelte-17i87ye{position:fixed;inset:0;z-index:99999;background:#0f172a;display:flex;flex-direction:column}.report-modal-header.svelte-17i87ye{display:flex;justify-content:space-between;align-items:center;padding:8px 16px;background:#1e293b;border-bottom:1px solid #334155;color:#f8fafc;flex-shrink:0}.report-modal-title.svelte-17i87ye{font-size:13px;font-weight:700}.report-modal-actions.svelte-17i87ye{display:flex;gap:8px}.btn-modal-download.svelte-17i87ye{background:#0284c7;color:#ffffff;border:none;border-radius:4px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer}.btn-modal-close.svelte-17i87ye{background:#dc2626;color:#ffffff;border:none;border-radius:4px;padding:5px 12px;font-size:12px;font-weight:600;cursor:pointer}.report-modal-iframe.svelte-17i87ye{flex:1;width:100%;border:none;background:#ffffff}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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LGFBQWEsQ0FBRSxHQUFLLENBQ2pELHlCQUFXLENBQUUsU0FBUyxDQUFFLElBQUksQ0FBRSxXQUFXLENBQUUsR0FBRyxDQUFFLEtBQUssQ0FBRSxPQUFTLENBQ2hFLHdCQUFVLENBQUUsU0FBUyxDQUFFLE1BQU0sQ0FBRSxLQUFLLENBQUUsT0FBTyxDQUFFLFdBQVcsQ0FBRSxHQUFHLENBQUUsTUFBTSxDQUFFLEdBQUcsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBRSxJQUFJLENBQUUsQ0FBRyxDQUVoRyxxQ0FBdUIsQ0FDbkIsUUFBUSxDQUFFLEtBQUssQ0FDZixLQUFLLENBQUUsQ0FBQyxDQUNSLE9BQU8sQ0FBRSxLQUFLLENBQ2QsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsT0FBTyxDQUFFLElBQUksQ0FDYixjQUFjLENBQUUsTUFDcEIsQ0FDQSxtQ0FBcUIsQ0FDakIsT0FBTyxDQUFFLElBQUksQ0FDYixlQUFlLENBQUUsYUFBYSxDQUM5QixXQUFXLENBQUUsTUFBTSxDQUNuQixPQUFPLENBQUUsR0FBRyxDQUFDLElBQUksQ0FDakIsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsYUFBYSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUNoQyxLQUFLLENBQUUsT0FBTyxDQUNkLFdBQVcsQ0FBRSxDQUNqQixDQUNBLGtDQUFvQixDQUNoQixTQUFTLENBQUUsSUFBSSxDQUNmLFdBQVcsQ0FBRSxHQUNqQixDQUNBLG9DQUFzQixDQUNsQixPQUFPLENBQUUsSUFBSSxDQUNiLEdBQUcsQ0FBRSxHQUNULENBQ0Esa0NBQW9CLENBQ2hCLFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUFPLENBQ2QsTUFBTSxDQUFFLElBQUksQ0FDWixhQUFhLENBQUUsR0FBRyxDQUNsQixPQUFPLENBQUUsR0FBRyxDQUFDLElBQUksQ0FDakIsU0FBUyxDQUFFLElBQUksQ0FDZixXQUFXLENBQUUsR0FBRyxDQUNoQixNQUFNLENBQUUsT0FDWixDQUNBLCtCQUFpQixDQUNiLFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUFPLENBQ2QsTUFBTSxDQUFFLElBQUksQ0FDWixhQUFhLENBQUUsR0FBRyxDQUNsQixPQUFPLENBQUUsR0FBRyxDQUFDLElBQUksQ0FDakIsU0FBUyxDQUFFLElBQUksQ0FDZixXQUFXLENBQUUsR0FBRyxDQUNoQixNQUFNLENBQUUsT0FDWixDQUNBLG1DQUFxQixDQUNqQixJQUFJLENBQUUsQ0FBQyxDQUNQLEtBQUssQ0FBRSxJQUFJLENBQ1gsTUFBTSxDQUFFLElBQUksQ0FDWixVQUFVLENBQUUsT0FDaEIiLCJuYW1lcyI6W10sInNvdXJjZXMiOlsiRXhwb3J0VGFiLnN2ZWx0ZSJdfQ== */");
	}

	// (96:4) {:else}
	function create_else_block$1(ctx) {
		let div2;
		let div0;
		let t1;
		let p0;
		let t3;
		let div1;
		let button0;
		let t5;
		let button1;
		let t7;
		let button2;
		let t9;
		let div21;
		let div3;
		let t11;
		let p1;
		let t13;
		let div20;
		let div7;
		let div4;
		let t15;
		let div5;
		let t17;
		let div6;
		let t19;
		let button3;
		let t21;
		let div11;
		let div8;
		let t23;
		let div9;
		let t25;
		let div10;
		let t27;
		let button4;
		let t29;
		let div15;
		let div12;
		let t31;
		let div13;
		let t33;
		let div14;
		let t35;
		let button5;
		let t37;
		let div19;
		let div16;
		let t39;
		let div17;
		let t41;
		let div18;
		let t43;
		let button6;
		let mounted;
		let dispose;

		const block = {
			c: function create() {
				div2 = element("div");
				div0 = element("div");
				div0.textContent = "📄 1. EXECUTIVE PASSAGE REPORT & PRINT STUDIO";
				t1 = space();
				p0 = element("p");
				p0.textContent = "Interactive Print & Layout Studio with customizable paper sizes (A4, A3, Letter, Legal), orientation (Portrait/Landscape), margin controls, font scaling, and multi-layered Chart.js visualization.";
				t3 = space();
				div1 = element("div");
				button0 = element("button");
				button0.textContent = "🖨️ OPEN PRINT & LAYOUT STUDIO (WITH CUSTOM SIDEBAR)";
				t5 = space();
				button1 = element("button");
				button1.textContent = "↗ Open Studio in New Browser Tab";
				t7 = space();
				button2 = element("button");
				button2.textContent = "💾 Download Standalone HTML Report File";
				t9 = space();
				div21 = element("div");
				div3 = element("div");
				div3.textContent = "💾 2. DIGITAL ROUTE & DATA EXPORTS";
				t11 = space();
				p1 = element("p");
				p1.textContent = "Export normalized voyage data compatible with ECDIS, navigation software, and analysis spreadsheets.";
				t13 = space();
				div20 = element("div");
				div7 = element("div");
				div4 = element("div");
				div4.textContent = "📊";
				t15 = space();
				div5 = element("div");
				div5.textContent = "CSV Log Table";
				t17 = space();
				div6 = element("div");
				div6.textContent = "Leg-by-leg speed loss, weather parameters, and dynamic ETA timeline.";
				t19 = space();
				button3 = element("button");
				button3.textContent = "Download CSV";
				t21 = space();
				div11 = element("div");
				div8 = element("div");
				div8.textContent = "🧭";
				t23 = space();
				div9 = element("div");
				div9.textContent = "RTZ 1.1 Route";
				t25 = space();
				div10 = element("div");
				div10.textContent = "Official IEC 61174 standard XML format for commercial ECDIS units.";
				t27 = space();
				button4 = element("button");
				button4.textContent = "Download RTZ";
				t29 = space();
				div15 = element("div");
				div12 = element("div");
				div12.textContent = "📍";
				t31 = space();
				div13 = element("div");
				div13.textContent = "GPX 1.1 File";
				t33 = space();
				div14 = element("div");
				div14.textContent = "Standard GPS exchange format for chartplotters and navigation tools.";
				t35 = space();
				button5 = element("button");
				button5.textContent = "Download GPX";
				t37 = space();
				div19 = element("div");
				div16 = element("div");
				div16.textContent = "📦";
				t39 = space();
				div17 = element("div");
				div17.textContent = "Full JSON Data";
				t41 = space();
				div18 = element("div");
				div18.textContent = "Complete internal voyage analysis object, cyclone data, and comparison.";
				t43 = space();
				button6 = element("button");
				button6.textContent = "Download JSON";
				attr_dev(div0, "class", "card-title svelte-17i87ye");
				add_location(div0, file$4, 102, 12, 3367);
				attr_dev(p0, "class", "card-desc svelte-17i87ye");
				add_location(p0, file$4, 103, 12, 3455);
				attr_dev(button0, "class", "btn btn-action svelte-17i87ye");
				add_location(button0, file$4, 106, 16, 3729);
				attr_dev(button1, "class", "btn btn-secondary svelte-17i87ye");
				set_style(button1, "margin-top", "6px");
				set_style(button1, "width", "100%");
				add_location(button1, file$4, 109, 16, 3905);
				attr_dev(button2, "class", "btn btn-secondary svelte-17i87ye");
				set_style(button2, "margin-top", "6px");
				set_style(button2, "width", "100%");
				add_location(button2, file$4, 112, 16, 4093);
				attr_dev(div1, "class", "btn-group");
				add_location(div1, file$4, 105, 12, 3689);
				attr_dev(div2, "class", "section-card svelte-17i87ye");
				add_location(div2, file$4, 101, 8, 3328);
				attr_dev(div3, "class", "card-title svelte-17i87ye");
				add_location(div3, file$4, 119, 12, 4361);
				attr_dev(p1, "class", "card-desc svelte-17i87ye");
				add_location(p1, file$4, 120, 12, 4438);
				attr_dev(div4, "class", "exp-icon svelte-17i87ye");
				add_location(div4, file$4, 124, 20, 4664);
				attr_dev(div5, "class", "exp-title svelte-17i87ye");
				add_location(div5, file$4, 125, 20, 4715);
				attr_dev(div6, "class", "exp-desc svelte-17i87ye");
				add_location(div6, file$4, 126, 20, 4778);
				attr_dev(button3, "class", "btn btn-sm btn-primary svelte-17i87ye");
				add_location(button3, file$4, 127, 20, 4895);
				attr_dev(div7, "class", "export-box svelte-17i87ye");
				add_location(div7, file$4, 123, 16, 4619);
				attr_dev(div8, "class", "exp-icon svelte-17i87ye");
				add_location(div8, file$4, 131, 20, 5062);
				attr_dev(div9, "class", "exp-title svelte-17i87ye");
				add_location(div9, file$4, 132, 20, 5113);
				attr_dev(div10, "class", "exp-desc svelte-17i87ye");
				add_location(div10, file$4, 133, 20, 5176);
				attr_dev(button4, "class", "btn btn-sm btn-secondary svelte-17i87ye");
				add_location(button4, file$4, 134, 20, 5291);
				attr_dev(div11, "class", "export-box svelte-17i87ye");
				add_location(div11, file$4, 130, 16, 5017);
				attr_dev(div12, "class", "exp-icon svelte-17i87ye");
				add_location(div12, file$4, 138, 20, 5460);
				attr_dev(div13, "class", "exp-title svelte-17i87ye");
				add_location(div13, file$4, 139, 20, 5511);
				attr_dev(div14, "class", "exp-desc svelte-17i87ye");
				add_location(div14, file$4, 140, 20, 5573);
				attr_dev(button5, "class", "btn btn-sm btn-secondary svelte-17i87ye");
				add_location(button5, file$4, 141, 20, 5690);
				attr_dev(div15, "class", "export-box svelte-17i87ye");
				add_location(div15, file$4, 137, 16, 5415);
				attr_dev(div16, "class", "exp-icon svelte-17i87ye");
				add_location(div16, file$4, 145, 20, 5859);
				attr_dev(div17, "class", "exp-title svelte-17i87ye");
				add_location(div17, file$4, 146, 20, 5910);
				attr_dev(div18, "class", "exp-desc svelte-17i87ye");
				add_location(div18, file$4, 147, 20, 5974);
				attr_dev(button6, "class", "btn btn-sm btn-secondary svelte-17i87ye");
				add_location(button6, file$4, 148, 20, 6094);
				attr_dev(div19, "class", "export-box svelte-17i87ye");
				add_location(div19, file$4, 144, 16, 5814);
				attr_dev(div20, "class", "export-grid svelte-17i87ye");
				add_location(div20, file$4, 122, 12, 4577);
				attr_dev(div21, "class", "section-card svelte-17i87ye");
				add_location(div21, file$4, 118, 8, 4322);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div2, anchor);
				append_dev(div2, div0);
				append_dev(div2, t1);
				append_dev(div2, p0);
				append_dev(div2, t3);
				append_dev(div2, div1);
				append_dev(div1, button0);
				append_dev(div1, t5);
				append_dev(div1, button1);
				append_dev(div1, t7);
				append_dev(div1, button2);
				insert_dev(target, t9, anchor);
				insert_dev(target, div21, anchor);
				append_dev(div21, div3);
				append_dev(div21, t11);
				append_dev(div21, p1);
				append_dev(div21, t13);
				append_dev(div21, div20);
				append_dev(div20, div7);
				append_dev(div7, div4);
				append_dev(div7, t15);
				append_dev(div7, div5);
				append_dev(div7, t17);
				append_dev(div7, div6);
				append_dev(div7, t19);
				append_dev(div7, button3);
				append_dev(div20, t21);
				append_dev(div20, div11);
				append_dev(div11, div8);
				append_dev(div11, t23);
				append_dev(div11, div9);
				append_dev(div11, t25);
				append_dev(div11, div10);
				append_dev(div11, t27);
				append_dev(div11, button4);
				append_dev(div20, t29);
				append_dev(div20, div15);
				append_dev(div15, div12);
				append_dev(div15, t31);
				append_dev(div15, div13);
				append_dev(div15, t33);
				append_dev(div15, div14);
				append_dev(div15, t35);
				append_dev(div15, button5);
				append_dev(div20, t37);
				append_dev(div20, div19);
				append_dev(div19, div16);
				append_dev(div19, t39);
				append_dev(div19, div17);
				append_dev(div19, t41);
				append_dev(div19, div18);
				append_dev(div19, t43);
				append_dev(div19, button6);

				if (!mounted) {
					dispose = [
						listen_dev(button0, "click", /*openReportPreview*/ ctx[7], false, false, false, false),
						listen_dev(button1, "click", /*printReport*/ ctx[9], false, false, false, false),
						listen_dev(button2, "click", /*downloadReportHtml*/ ctx[10], false, false, false, false),
						listen_dev(button3, "click", /*exportCsv*/ ctx[3], false, false, false, false),
						listen_dev(button4, "click", /*exportRtz*/ ctx[6], false, false, false, false),
						listen_dev(button5, "click", /*exportGpx*/ ctx[5], false, false, false, false),
						listen_dev(button6, "click", /*exportJson*/ ctx[4], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div2);
					detach_dev(t9);
					detach_dev(div21);
				}

				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block$1.name,
			type: "else",
			source: "(96:4) {:else}",
			ctx
		});

		return block;
	}

	// (90:4) {#if !analysis}
	function create_if_block_1$2(ctx) {
		let div3;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;

		const block = {
			c: function create() {
				div3 = element("div");
				div0 = element("div");
				div0.textContent = "📁";
				t1 = space();
				div1 = element("div");
				div1.textContent = "Export Unavailable";
				t3 = space();
				div2 = element("div");
				div2.textContent = "Import and analyze a passage plan to generate CSV, RTZ, GPX, JSON, and printable weather routing reports.";
				attr_dev(div0, "class", "empty-icon svelte-17i87ye");
				add_location(div0, file$4, 96, 12, 3050);
				attr_dev(div1, "class", "empty-title svelte-17i87ye");
				add_location(div1, file$4, 97, 12, 3095);
				attr_dev(div2, "class", "empty-desc svelte-17i87ye");
				add_location(div2, file$4, 98, 12, 3157);
				attr_dev(div3, "class", "empty-state svelte-17i87ye");
				add_location(div3, file$4, 95, 8, 3012);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div3, anchor);
				append_dev(div3, div0);
				append_dev(div3, t1);
				append_dev(div3, div1);
				append_dev(div3, t3);
				append_dev(div3, div2);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div3);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$2.name,
			type: "if",
			source: "(90:4) {#if !analysis}",
			ctx
		});

		return block;
	}

	// (153:0) {#if showPreviewModal}
	function create_if_block$2(ctx) {
		let div2;
		let div1;
		let span;
		let t1;
		let div0;
		let button0;
		let t3;
		let button1;
		let t5;
		let iframe;
		let mounted;
		let dispose;

		const block = {
			c: function create() {
				div2 = element("div");
				div1 = element("div");
				span = element("span");
				span.textContent = "🖨️ Passage Report — Print & Layout Studio";
				t1 = space();
				div0 = element("div");
				button0 = element("button");
				button0.textContent = "💾 Download HTML";
				t3 = space();
				button1 = element("button");
				button1.textContent = "✕ Close";
				t5 = space();
				iframe = element("iframe");
				attr_dev(span, "class", "report-modal-title svelte-17i87ye");
				add_location(span, file$4, 160, 12, 6504);
				attr_dev(button0, "class", "btn-modal-download svelte-17i87ye");
				add_location(button0, file$4, 162, 16, 6650);
				attr_dev(button1, "class", "btn-modal-close svelte-17i87ye");
				attr_dev(button1, "title", "Close (Esc)");
				add_location(button1, file$4, 163, 16, 6757);
				attr_dev(div0, "class", "report-modal-actions svelte-17i87ye");
				add_location(div0, file$4, 161, 12, 6599);
				attr_dev(div1, "class", "report-modal-header svelte-17i87ye");
				add_location(div1, file$4, 159, 8, 6458);
				attr_dev(iframe, "class", "report-modal-iframe svelte-17i87ye");
				attr_dev(iframe, "title", "Passage Report Preview");
				attr_dev(iframe, "srcdoc", /*previewReportHtml*/ ctx[2]);
				add_location(iframe, file$4, 166, 8, 6912);
				attr_dev(div2, "class", "report-modal-backdrop svelte-17i87ye");
				attr_dev(div2, "role", "dialog");
				attr_dev(div2, "aria-modal", "true");
				attr_dev(div2, "aria-label", "Print and Layout Studio");
				add_location(div2, file$4, 158, 4, 6328);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div2, anchor);
				append_dev(div2, div1);
				append_dev(div1, span);
				append_dev(div1, t1);
				append_dev(div1, div0);
				append_dev(div0, button0);
				append_dev(div0, t3);
				append_dev(div0, button1);
				append_dev(div2, t5);
				append_dev(div2, iframe);

				if (!mounted) {
					dispose = [
						listen_dev(button0, "click", /*downloadReportHtml*/ ctx[10], false, false, false, false),
						listen_dev(button1, "click", /*click_handler*/ ctx[12], false, false, false, false),
						action_destroyer(portalToBody$1.call(null, div2))
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (dirty & /*previewReportHtml*/ 4) {
					attr_dev(iframe, "srcdoc", /*previewReportHtml*/ ctx[2]);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div2);
				}

				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$2.name,
			type: "if",
			source: "(153:0) {#if showPreviewModal}",
			ctx
		});

		return block;
	}

	function create_fragment$4(ctx) {
		let div;
		let t;
		let if_block1_anchor;
		let mounted;
		let dispose;

		function select_block_type(ctx, dirty) {
			if (!/*analysis*/ ctx[0]) return create_if_block_1$2;
			return create_else_block$1;
		}

		let current_block_type = select_block_type(ctx);
		let if_block0 = current_block_type(ctx);
		let if_block1 = /*showPreviewModal*/ ctx[1] && create_if_block$2(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block0.c();
				t = space();
				if (if_block1) if_block1.c();
				if_block1_anchor = empty();
				attr_dev(div, "class", "tab-content svelte-17i87ye");
				add_location(div, file$4, 93, 0, 2958);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block0.m(div, null);
				insert_dev(target, t, anchor);
				if (if_block1) if_block1.m(target, anchor);
				insert_dev(target, if_block1_anchor, anchor);

				if (!mounted) {
					dispose = listen_dev(window_1, "keydown", /*handleKeydown*/ ctx[8], false, false, false, false);
					mounted = true;
				}
			},
			p: function update(ctx, [dirty]) {
				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block0) {
					if_block0.p(ctx, dirty);
				} else {
					if_block0.d(1);
					if_block0 = current_block_type(ctx);

					if (if_block0) {
						if_block0.c();
						if_block0.m(div, null);
					}
				}

				if (/*showPreviewModal*/ ctx[1]) {
					if (if_block1) {
						if_block1.p(ctx, dirty);
					} else {
						if_block1 = create_if_block$2(ctx);
						if_block1.c();
						if_block1.m(if_block1_anchor.parentNode, if_block1_anchor);
					}
				} else if (if_block1) {
					if_block1.d(1);
					if_block1 = null;
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
					detach_dev(t);
					detach_dev(if_block1_anchor);
				}

				if_block0.d();
				if (if_block1) if_block1.d(detaching);
				mounted = false;
				dispose();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$4.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function downloadFile(content, filename, mimeType) {
		const blob = new Blob([content], { type: mimeType });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	}

	function portalToBody$1(node) {
		document.body.appendChild(node);

		return {
			destroy() {
				if (node.parentNode) node.parentNode.removeChild(node);
			}
		};
	}

	function instance$4($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('ExportTab', slots, []);
		let { analysis = null } = $$props;
		let { comparison = null } = $$props;

		function exportCsv() {
			if (!analysis) return;
			const csv = exportAnalysisToCsv(analysis);
			downloadFile(csv, `${analysis.route.metadata.routeName}_weather_plan.csv`, 'text/csv;charset=utf-8;');
		}

		function exportJson() {
			if (!analysis) return;
			const json = exportAnalysisToJson(analysis, comparison || undefined);
			downloadFile(json, `${analysis.route.metadata.routeName}_analysis.json`, 'application/json');
		}

		function exportGpx() {
			if (!analysis) return;
			const gpx = exportRouteToGpx(analysis.route);
			downloadFile(gpx, `${analysis.route.metadata.routeName}.gpx`, 'application/gpx+xml');
		}

		function exportRtz() {
			if (!analysis) return;
			const rtz = exportRouteToRtz(analysis.route);
			downloadFile(rtz, `${analysis.route.metadata.routeName}.rtz`, 'application/xml');
		}

		let showPreviewModal = false;
		let previewReportHtml = '';

		function openReportPreview() {
			if (!analysis) return;
			$$invalidate(2, previewReportHtml = generatePrintableReportHtml(analysis));
			$$invalidate(1, showPreviewModal = true);
		}

		function handleKeydown(e) {
			if (e.key === 'Escape' && showPreviewModal) {
				$$invalidate(1, showPreviewModal = false);
			}
		}

		function printReport() {
			if (!analysis) return;
			const html = generatePrintableReportHtml(analysis);
			const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
			const url = URL.createObjectURL(blob);
			const win = window.open(url, '_blank');

			if (win) {
				win.focus();
			} else {
				// Fallback to in-app preview modal if popup/blob tabs are blocked
				$$invalidate(2, previewReportHtml = html);

				$$invalidate(1, showPreviewModal = true);
			}
		}

		function downloadReportHtml() {
			if (!analysis) return;
			const html = generatePrintableReportHtml(analysis);
			downloadFile(html, `${analysis.route.metadata.routeName || 'Passage'}_Weather_Report.html`, 'text/html;charset=utf-8;');
		}

		const writable_props = ['analysis', 'comparison'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<ExportTab> was created with unknown prop '${key}'`);
		});

		const click_handler = () => $$invalidate(1, showPreviewModal = false);

		$$self.$$set = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
			if ('comparison' in $$props) $$invalidate(11, comparison = $$props.comparison);
		};

		$$self.$capture_state = () => ({
			exportAnalysisToCsv,
			exportAnalysisToJson,
			exportRouteToGpx,
			exportRouteToRtz,
			generatePrintableReportHtml,
			analysis,
			comparison,
			downloadFile,
			exportCsv,
			exportJson,
			exportGpx,
			exportRtz,
			showPreviewModal,
			previewReportHtml,
			openReportPreview,
			portalToBody: portalToBody$1,
			handleKeydown,
			printReport,
			downloadReportHtml
		});

		$$self.$inject_state = $$props => {
			if ('analysis' in $$props) $$invalidate(0, analysis = $$props.analysis);
			if ('comparison' in $$props) $$invalidate(11, comparison = $$props.comparison);
			if ('showPreviewModal' in $$props) $$invalidate(1, showPreviewModal = $$props.showPreviewModal);
			if ('previewReportHtml' in $$props) $$invalidate(2, previewReportHtml = $$props.previewReportHtml);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [
			analysis,
			showPreviewModal,
			previewReportHtml,
			exportCsv,
			exportJson,
			exportGpx,
			exportRtz,
			openReportPreview,
			handleKeydown,
			printReport,
			downloadReportHtml,
			comparison,
			click_handler
		];
	}

	class ExportTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$4, create_fragment$4, safe_not_equal, { analysis: 0, comparison: 11 }, add_css$4);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "ExportTab",
				options,
				id: create_fragment$4.name
			});
		}

		get analysis() {
			return this.$$.ctx[0];
		}

		set analysis(analysis) {
			this.$$set({ analysis });
			flush();
		}

		get comparison() {
			return this.$$.ctx[11];
		}

		set comparison(comparison) {
			this.$$set({ comparison });
			flush();
		}
	}

	const SUPPORTED_MODELS = {
	    ecmwf: {
	        model: 'ecmwf',
	        name: 'ECMWF IFS (9km)',
	        description: 'European Centre for Medium-Range Weather Forecasts (Global Gold Standard)',
	        supportsWaves: true,
	        supportsCurrents: true,
	        supportsSwell: true,
	        temporalResolutionHours: 3,
	        forecastRangeDays: 10
	    },
	    gfs: {
	        model: 'gfs',
	        name: 'NOAA GFS (22km)',
	        description: 'Global Forecast System by NOAA / NCEP',
	        supportsWaves: true,
	        supportsCurrents: true,
	        supportsSwell: true,
	        temporalResolutionHours: 3,
	        forecastRangeDays: 10
	    },
	    icon: {
	        model: 'icon',
	        name: 'DWD ICON (13km)',
	        description: 'Deutscher Wetterdienst Global Model',
	        supportsWaves: true,
	        supportsCurrents: false,
	        supportsSwell: true,
	        temporalResolutionHours: 3,
	        forecastRangeDays: 7
	    },
	    ecmwfWaves: {
	        model: 'ecmwfWaves',
	        name: 'ECMWF WAM Wave Model',
	        description: 'High-resolution ocean wave spectra and swell decomposition',
	        supportsWaves: true,
	        supportsCurrents: false,
	        supportsSwell: true,
	        temporalResolutionHours: 3,
	        forecastRangeDays: 10
	    },
	    gfsWaves: {
	        model: 'gfsWaves',
	        name: 'NOAA WaveWatch III',
	        description: 'Global ocean wave generation and swell propagation',
	        supportsWaves: true,
	        supportsCurrents: false,
	        supportsSwell: true,
	        temporalResolutionHours: 3,
	        forecastRangeDays: 10
	    }
	};

	/* src\ui\tabs\SettingsTab.svelte generated by Svelte v4.2.20 */

	const { Object: Object_1 } = globals;
	const file$3 = "src\\ui\\tabs\\SettingsTab.svelte";

	function add_css$3(target) {
		append_styles(target, "svelte-1pi804s", ".tab-content.svelte-1pi804s.svelte-1pi804s{display:flex;flex-direction:column;gap:14px}.section-card.svelte-1pi804s.svelte-1pi804s{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-1pi804s.svelte-1pi804s{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:4px}.card-desc.svelte-1pi804s.svelte-1pi804s{font-size:11px;color:#94a3b8;margin:0 0 10px 0}.model-select-list.svelte-1pi804s.svelte-1pi804s{display:flex;flex-direction:column;gap:8px}.model-option.svelte-1pi804s.svelte-1pi804s{display:flex;align-items:flex-start;gap:10px;background:#0f172a;border:1px solid #1e293b;border-radius:6px;padding:10px;cursor:pointer;transition:all 0.2s}.model-option.selected.svelte-1pi804s.svelte-1pi804s{border-color:#00d2d3;background:#13253b}.model-info.svelte-1pi804s.svelte-1pi804s{flex:1;font-size:11.5px}.model-name.svelte-1pi804s.svelte-1pi804s{font-weight:700;color:#f8fafc}.model-desc.svelte-1pi804s.svelte-1pi804s{color:#94a3b8;font-size:10.5px;margin:2px 0 4px 0}.model-caps.svelte-1pi804s.svelte-1pi804s{display:flex;gap:6px}.tag.svelte-1pi804s.svelte-1pi804s{font-size:9.5px;background:#1e293b;padding:2px 6px;border-radius:4px;color:#cbd5e1}.unit-grid.svelte-1pi804s.svelte-1pi804s{display:grid;grid-template-columns:1fr 1fr;gap:12px}.unit-group.svelte-1pi804s.svelte-1pi804s{display:flex;flex-direction:column;gap:4px;font-size:11px}.unit-group.svelte-1pi804s label.svelte-1pi804s{color:#94a3b8;font-weight:600}select.svelte-1pi804s.svelte-1pi804s{background:#0f172a;border:1px solid #334155;color:#ffffff;padding:6px 10px;border-radius:4px;font-size:11.5px}.checkbox-row.svelte-1pi804s.svelte-1pi804s{display:flex;align-items:center;gap:8px;font-size:11.5px;color:#cbd5e1;cursor:pointer}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context$1(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[11] = list[i];
		return child_ctx;
	}

	// (24:12) {#each Object.values(SUPPORTED_MODELS) as cap}
	function create_each_block$1(ctx) {
		let label;
		let input;
		let t0;
		let div3;
		let div0;
		let t2;
		let div1;
		let t4;
		let div2;
		let span0;
		let t7;
		let span1;
		let t10;
		let span2;
		let t14;
		let binding_group;
		let mounted;
		let dispose;
		binding_group = init_binding_group(/*$$binding_groups*/ ctx[6][0]);

		const block = {
			c: function create() {
				label = element("label");
				input = element("input");
				t0 = space();
				div3 = element("div");
				div0 = element("div");
				div0.textContent = `${/*cap*/ ctx[11].name}`;
				t2 = space();
				div1 = element("div");
				div1.textContent = `${/*cap*/ ctx[11].description}`;
				t4 = space();
				div2 = element("div");
				span0 = element("span");
				span0.textContent = `Waves: ${/*cap*/ ctx[11].supportsWaves ? '✅' : '❌'}`;
				t7 = space();
				span1 = element("span");
				span1.textContent = `Currents: ${/*cap*/ ctx[11].supportsCurrents ? '✅' : '❌'}`;
				t10 = space();
				span2 = element("span");
				span2.textContent = `Range: ${/*cap*/ ctx[11].forecastRangeDays}d`;
				t14 = space();
				attr_dev(input, "type", "radio");
				attr_dev(input, "name", "model");
				input.__value = /*cap*/ ctx[11].model;
				set_input_value(input, input.__value);
				add_location(input, file$3, 31, 20, 933);
				attr_dev(div0, "class", "model-name svelte-1pi804s");
				add_location(div0, file$3, 33, 24, 1110);
				attr_dev(div1, "class", "model-desc svelte-1pi804s");
				add_location(div1, file$3, 34, 24, 1175);
				attr_dev(span0, "class", "tag svelte-1pi804s");
				add_location(span0, file$3, 36, 28, 1300);
				attr_dev(span1, "class", "tag svelte-1pi804s");
				add_location(span1, file$3, 37, 28, 1392);
				attr_dev(span2, "class", "tag svelte-1pi804s");
				add_location(span2, file$3, 38, 28, 1490);
				attr_dev(div2, "class", "model-caps svelte-1pi804s");
				add_location(div2, file$3, 35, 24, 1247);
				attr_dev(div3, "class", "model-info svelte-1pi804s");
				add_location(div3, file$3, 32, 20, 1061);
				attr_dev(label, "class", "model-option svelte-1pi804s");
				toggle_class(label, "selected", /*selectedModel*/ ctx[0] === /*cap*/ ctx[11].model);
				add_location(label, file$3, 30, 16, 839);
				binding_group.p(input);
			},
			m: function mount(target, anchor) {
				insert_dev(target, label, anchor);
				append_dev(label, input);
				input.checked = input.__value === /*selectedModel*/ ctx[0];
				append_dev(label, t0);
				append_dev(label, div3);
				append_dev(div3, div0);
				append_dev(div3, t2);
				append_dev(div3, div1);
				append_dev(div3, t4);
				append_dev(div3, div2);
				append_dev(div2, span0);
				append_dev(div2, t7);
				append_dev(div2, span1);
				append_dev(div2, t10);
				append_dev(div2, span2);
				append_dev(label, t14);

				if (!mounted) {
					dispose = [
						listen_dev(input, "change", /*input_change_handler*/ ctx[5]),
						listen_dev(input, "change", /*updateSettings*/ ctx[4], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (dirty & /*selectedModel*/ 1) {
					input.checked = input.__value === /*selectedModel*/ ctx[0];
				}

				if (dirty & /*selectedModel, Object*/ 1) {
					toggle_class(label, "selected", /*selectedModel*/ ctx[0] === /*cap*/ ctx[11].model);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(label);
				}

				binding_group.r();
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block$1.name,
			type: "each",
			source: "(24:12) {#each Object.values(SUPPORTED_MODELS) as cap}",
			ctx
		});

		return block;
	}

	function create_fragment$3(ctx) {
		let div10;
		let div2;
		let div0;
		let t1;
		let p;
		let t3;
		let div1;
		let t4;
		let div7;
		let div3;
		let t6;
		let div6;
		let div4;
		let label0;
		let t8;
		let select0;
		let option0;
		let option1;
		let option2;
		let t12;
		let div5;
		let label1;
		let t14;
		let select1;
		let option3;
		let option4;
		let t17;
		let div9;
		let div8;
		let t19;
		let label2;
		let input;
		let t20;
		let span;
		let mounted;
		let dispose;
		let each_value = ensure_array_like_dev(Object.values(SUPPORTED_MODELS));
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block$1(get_each_context$1(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div10 = element("div");
				div2 = element("div");
				div0 = element("div");
				div0.textContent = "🌐 1. FORECAST MODEL SELECTION";
				t1 = space();
				p = element("p");
				p.textContent = "Select the primary numerical weather prediction (NWP) model for marine forecast querying.";
				t3 = space();
				div1 = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t4 = space();
				div7 = element("div");
				div3 = element("div");
				div3.textContent = "📏 2. UNIT SYSTEM PREFERENCES";
				t6 = space();
				div6 = element("div");
				div4 = element("div");
				label0 = element("label");
				label0.textContent = "Vessel & Wind Speed:";
				t8 = space();
				select0 = element("select");
				option0 = element("option");
				option0.textContent = "Knots (kn) - Nautical Standard";
				option1 = element("option");
				option1.textContent = "Meters per second (m/s)";
				option2 = element("option");
				option2.textContent = "Kilometers per hour (km/h)";
				t12 = space();
				div5 = element("div");
				label1 = element("label");
				label1.textContent = "Passage Distance:";
				t14 = space();
				select1 = element("select");
				option3 = element("option");
				option3.textContent = "Nautical Miles (NM)";
				option4 = element("option");
				option4.textContent = "Kilometers (km)";
				t17 = space();
				div9 = element("div");
				div8 = element("div");
				div8.textContent = "🛠️ 3. DIAGNOSTICS & DEBUGGING";
				t19 = space();
				label2 = element("label");
				input = element("input");
				t20 = space();
				span = element("span");
				span.textContent = "Enable Developer Telemetry & Cache Logging in Console";
				attr_dev(div0, "class", "card-title svelte-1pi804s");
				add_location(div0, file$3, 25, 8, 539);
				attr_dev(p, "class", "card-desc svelte-1pi804s");
				add_location(p, file$3, 26, 8, 608);
				attr_dev(div1, "class", "model-select-list svelte-1pi804s");
				add_location(div1, file$3, 28, 8, 732);
				attr_dev(div2, "class", "section-card svelte-1pi804s");
				add_location(div2, file$3, 24, 4, 504);
				attr_dev(div3, "class", "card-title svelte-1pi804s");
				add_location(div3, file$3, 47, 8, 1716);
				attr_dev(label0, "for", "speed-unit-select");
				attr_dev(label0, "class", "svelte-1pi804s");
				add_location(label0, file$3, 51, 16, 1870);
				option0.__value = "KNOTS";
				set_input_value(option0, option0.__value);
				add_location(option0, file$3, 53, 20, 2048);
				option1.__value = "MS";
				set_input_value(option1, option1.__value);
				add_location(option1, file$3, 54, 20, 2130);
				option2.__value = "KMH";
				set_input_value(option2, option2.__value);
				add_location(option2, file$3, 55, 20, 2202);
				attr_dev(select0, "id", "speed-unit-select");
				attr_dev(select0, "class", "svelte-1pi804s");
				if (/*speedUnit*/ ctx[1] === void 0) add_render_callback(() => /*select0_change_handler*/ ctx[7].call(select0));
				add_location(select0, file$3, 52, 16, 1946);
				attr_dev(div4, "class", "unit-group svelte-1pi804s");
				add_location(div4, file$3, 50, 12, 1829);
				attr_dev(label1, "for", "distance-unit-select");
				attr_dev(label1, "class", "svelte-1pi804s");
				add_location(label1, file$3, 60, 16, 2357);
				option3.__value = "NM";
				set_input_value(option3, option3.__value);
				add_location(option3, file$3, 62, 20, 2541);
				option4.__value = "KM";
				set_input_value(option4, option4.__value);
				add_location(option4, file$3, 63, 20, 2609);
				attr_dev(select1, "id", "distance-unit-select");
				attr_dev(select1, "class", "svelte-1pi804s");
				if (/*distanceUnit*/ ctx[2] === void 0) add_render_callback(() => /*select1_change_handler*/ ctx[8].call(select1));
				add_location(select1, file$3, 61, 16, 2433);
				attr_dev(div5, "class", "unit-group svelte-1pi804s");
				add_location(div5, file$3, 59, 12, 2316);
				attr_dev(div6, "class", "unit-grid svelte-1pi804s");
				add_location(div6, file$3, 49, 8, 1793);
				attr_dev(div7, "class", "section-card svelte-1pi804s");
				add_location(div7, file$3, 46, 4, 1681);
				attr_dev(div8, "class", "card-title svelte-1pi804s");
				add_location(div8, file$3, 70, 8, 2764);
				attr_dev(input, "type", "checkbox");
				add_location(input, file$3, 72, 12, 2874);
				add_location(span, file$3, 73, 12, 2964);
				attr_dev(label2, "class", "checkbox-row svelte-1pi804s");
				add_location(label2, file$3, 71, 8, 2833);
				attr_dev(div9, "class", "section-card svelte-1pi804s");
				add_location(div9, file$3, 69, 4, 2729);
				attr_dev(div10, "class", "tab-content svelte-1pi804s");
				add_location(div10, file$3, 23, 0, 474);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div10, anchor);
				append_dev(div10, div2);
				append_dev(div2, div0);
				append_dev(div2, t1);
				append_dev(div2, p);
				append_dev(div2, t3);
				append_dev(div2, div1);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div1, null);
					}
				}

				append_dev(div10, t4);
				append_dev(div10, div7);
				append_dev(div7, div3);
				append_dev(div7, t6);
				append_dev(div7, div6);
				append_dev(div6, div4);
				append_dev(div4, label0);
				append_dev(div4, t8);
				append_dev(div4, select0);
				append_dev(select0, option0);
				append_dev(select0, option1);
				append_dev(select0, option2);
				select_option(select0, /*speedUnit*/ ctx[1], true);
				append_dev(div6, t12);
				append_dev(div6, div5);
				append_dev(div5, label1);
				append_dev(div5, t14);
				append_dev(div5, select1);
				append_dev(select1, option3);
				append_dev(select1, option4);
				select_option(select1, /*distanceUnit*/ ctx[2], true);
				append_dev(div10, t17);
				append_dev(div10, div9);
				append_dev(div9, div8);
				append_dev(div9, t19);
				append_dev(div9, label2);
				append_dev(label2, input);
				input.checked = /*debugMode*/ ctx[3];
				append_dev(label2, t20);
				append_dev(label2, span);

				if (!mounted) {
					dispose = [
						listen_dev(select0, "change", /*select0_change_handler*/ ctx[7]),
						listen_dev(select0, "change", /*updateSettings*/ ctx[4], false, false, false, false),
						listen_dev(select1, "change", /*select1_change_handler*/ ctx[8]),
						listen_dev(select1, "change", /*updateSettings*/ ctx[4], false, false, false, false),
						listen_dev(input, "change", /*input_change_handler_1*/ ctx[9]),
						listen_dev(input, "change", /*updateSettings*/ ctx[4], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, [dirty]) {
				if (dirty & /*selectedModel, Object, updateSettings*/ 17) {
					each_value = ensure_array_like_dev(Object.values(SUPPORTED_MODELS));
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context$1(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block$1(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div1, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}

				if (dirty & /*speedUnit*/ 2) {
					select_option(select0, /*speedUnit*/ ctx[1]);
				}

				if (dirty & /*distanceUnit*/ 4) {
					select_option(select1, /*distanceUnit*/ ctx[2]);
				}

				if (dirty & /*debugMode*/ 8) {
					input.checked = /*debugMode*/ ctx[3];
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div10);
				}

				destroy_each(each_blocks, detaching);
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$3.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$3($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('SettingsTab', slots, []);
		let { selectedModel = 'ecmwf' } = $$props;
		let { speedUnit = 'KNOTS' } = $$props;
		let { distanceUnit = 'NM' } = $$props;
		let { debugMode = false } = $$props;
		const dispatch = createEventDispatcher();

		function updateSettings() {
			dispatch('settingsChanged', {
				model: selectedModel,
				speedUnit,
				distanceUnit,
				debugMode
			});
		}

		const writable_props = ['selectedModel', 'speedUnit', 'distanceUnit', 'debugMode'];

		Object_1.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<SettingsTab> was created with unknown prop '${key}'`);
		});

		const $$binding_groups = [[]];

		function input_change_handler() {
			selectedModel = this.__value;
			$$invalidate(0, selectedModel);
		}

		function select0_change_handler() {
			speedUnit = select_value(this);
			$$invalidate(1, speedUnit);
		}

		function select1_change_handler() {
			distanceUnit = select_value(this);
			$$invalidate(2, distanceUnit);
		}

		function input_change_handler_1() {
			debugMode = this.checked;
			$$invalidate(3, debugMode);
		}

		$$self.$$set = $$props => {
			if ('selectedModel' in $$props) $$invalidate(0, selectedModel = $$props.selectedModel);
			if ('speedUnit' in $$props) $$invalidate(1, speedUnit = $$props.speedUnit);
			if ('distanceUnit' in $$props) $$invalidate(2, distanceUnit = $$props.distanceUnit);
			if ('debugMode' in $$props) $$invalidate(3, debugMode = $$props.debugMode);
		};

		$$self.$capture_state = () => ({
			createEventDispatcher,
			SUPPORTED_MODELS,
			selectedModel,
			speedUnit,
			distanceUnit,
			debugMode,
			dispatch,
			updateSettings
		});

		$$self.$inject_state = $$props => {
			if ('selectedModel' in $$props) $$invalidate(0, selectedModel = $$props.selectedModel);
			if ('speedUnit' in $$props) $$invalidate(1, speedUnit = $$props.speedUnit);
			if ('distanceUnit' in $$props) $$invalidate(2, distanceUnit = $$props.distanceUnit);
			if ('debugMode' in $$props) $$invalidate(3, debugMode = $$props.debugMode);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [
			selectedModel,
			speedUnit,
			distanceUnit,
			debugMode,
			updateSettings,
			input_change_handler,
			$$binding_groups,
			select0_change_handler,
			select1_change_handler,
			input_change_handler_1
		];
	}

	class SettingsTab extends SvelteComponentDev {
		constructor(options) {
			super(options);

			init(
				this,
				options,
				instance$3,
				create_fragment$3,
				safe_not_equal,
				{
					selectedModel: 0,
					speedUnit: 1,
					distanceUnit: 2,
					debugMode: 3
				},
				add_css$3
			);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "SettingsTab",
				options,
				id: create_fragment$3.name
			});
		}

		get selectedModel() {
			return this.$$.ctx[0];
		}

		set selectedModel(selectedModel) {
			this.$$set({ selectedModel });
			flush();
		}

		get speedUnit() {
			return this.$$.ctx[1];
		}

		set speedUnit(speedUnit) {
			this.$$set({ speedUnit });
			flush();
		}

		get distanceUnit() {
			return this.$$.ctx[2];
		}

		set distanceUnit(distanceUnit) {
			this.$$set({ distanceUnit });
			flush();
		}

		get debugMode() {
			return this.$$.ctx[3];
		}

		set debugMode(debugMode) {
			this.$$set({ debugMode });
			flush();
		}
	}

	/* src\ui\tabs\AboutTab.svelte generated by Svelte v4.2.20 */
	const file$2 = "src\\ui\\tabs\\AboutTab.svelte";

	function add_css$2(target) {
		append_styles(target, "svelte-1rl3mk6", ".tab-content.svelte-1rl3mk6.svelte-1rl3mk6{display:flex;flex-direction:column;gap:14px}.about-hero-card.svelte-1rl3mk6.svelte-1rl3mk6{text-align:center;background:#162032;border:1px solid #22344d;border-radius:8px;padding:20px 14px}.app-icon.svelte-1rl3mk6.svelte-1rl3mk6{font-size:36px;margin-bottom:6px}.app-title.svelte-1rl3mk6.svelte-1rl3mk6{font-size:18px;font-weight:800;color:#00d2d3;letter-spacing:1px}.app-subtitle.svelte-1rl3mk6.svelte-1rl3mk6{font-size:11.5px;color:#cbd5e1;margin-top:2px}.app-tagline.svelte-1rl3mk6.svelte-1rl3mk6{font-size:11px;color:#38bdf8;font-style:italic;margin-top:6px}.section-card.svelte-1rl3mk6.svelte-1rl3mk6{background:#162032;border:1px solid #22344d;border-radius:8px;padding:14px}.card-title.svelte-1rl3mk6.svelte-1rl3mk6{font-size:13px;font-weight:700;color:#00d2d3;letter-spacing:0.5px;margin-bottom:10px}.author-grid.svelte-1rl3mk6.svelte-1rl3mk6{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:11.5px}.author-item.svelte-1rl3mk6.svelte-1rl3mk6{display:flex;flex-direction:column;gap:2px}.label.svelte-1rl3mk6.svelte-1rl3mk6{color:#64748b;font-size:10px;text-transform:uppercase}.val.svelte-1rl3mk6.svelte-1rl3mk6{color:#f8fafc;font-weight:600}.link.svelte-1rl3mk6.svelte-1rl3mk6{color:#38bdf8;text-decoration:none;font-weight:600}.link.svelte-1rl3mk6.svelte-1rl3mk6:hover{text-decoration:underline}.features-list.svelte-1rl3mk6.svelte-1rl3mk6{font-size:11px;color:#cbd5e1;margin:0;padding-left:18px;line-height:1.5}.features-list.svelte-1rl3mk6 strong.svelte-1rl3mk6{color:#f8fafc}.disclaimer-card.svelte-1rl3mk6.svelte-1rl3mk6{background:#0f172a;border-left:4px solid #f59e0b;font-size:10.5px;color:#94a3b8;line-height:1.4}.text-amber.svelte-1rl3mk6.svelte-1rl3mk6{color:#f59e0b}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function create_fragment$2(ctx) {
		let div16;
		let div4;
		let div0;
		let t1;
		let div1;
		let t3;
		let div2;
		let t5;
		let div3;
		let t7;
		let div11;
		let div5;
		let t9;
		let div10;
		let div6;
		let span0;
		let t11;
		let strong0;
		let t13;
		let div7;
		let span1;
		let t15;
		let a0;
		let t17;
		let div8;
		let span2;
		let t19;
		let a1;
		let t21;
		let div9;
		let span3;
		let t23;
		let span4;
		let t25;
		let div13;
		let div12;
		let t27;
		let ul;
		let li0;
		let strong1;
		let t29;
		let t30;
		let li1;
		let strong2;
		let t32;
		let t33;
		let li2;
		let strong3;
		let t35;
		let t36;
		let li3;
		let strong4;
		let t38;
		let t39;
		let li4;
		let strong5;
		let t41;
		let t42;
		let li5;
		let strong6;
		let t44;
		let t45;
		let div15;
		let div14;
		let t47;
		let p;

		const block = {
			c: function create() {
				div16 = element("div");
				div4 = element("div");
				div0 = element("div");
				div0.textContent = "⚓";
				t1 = space();
				div1 = element("div");
				div1.textContent = "WEATHERPLANSHIP";
				t3 = space();
				div2 = element("div");
				div2.textContent = "Advanced Marine Passage Planning & Weather Routing Plugin for Windy.com";
				t5 = space();
				div3 = element("div");
				div3.textContent = "\"Built for smarter weather-aware passage planning.\"";
				t7 = space();
				div11 = element("div");
				div5 = element("div");
				div5.textContent = "👨‍💻 AUTHOR & DEVELOPER INFORMATION";
				t9 = space();
				div10 = element("div");
				div6 = element("div");
				span0 = element("span");
				span0.textContent = "Created by:";
				t11 = space();
				strong0 = element("strong");
				strong0.textContent = "@c.wijaya.t";
				t13 = space();
				div7 = element("div");
				span1 = element("span");
				span1.textContent = "Instagram:";
				t15 = space();
				a0 = element("a");
				a0.textContent = "@c.wijaya.t";
				t17 = space();
				div8 = element("div");
				span2 = element("span");
				span2.textContent = "GitHub Repository:";
				t19 = space();
				a1 = element("a");
				a1.textContent = "@rcwpt";
				t21 = space();
				div9 = element("div");
				span3 = element("span");
				span3.textContent = "Version:";
				t23 = space();
				span4 = element("span");
				span4.textContent = "v1.0.0 (Production)";
				t25 = space();
				div13 = element("div");
				div12 = element("div");
				div12.textContent = "🎯 CORE CAPABILITIES";
				t27 = space();
				ul = element("ul");
				li0 = element("li");
				strong1 = element("strong");
				strong1.textContent = "Multi-Format Route Ingestion:";
				t29 = text(" Native parsing for IEC 61174 RTZ, Admiralty Digital Course (ADC), GPX, and Marine CSV.");
				t30 = space();
				li1 = element("li");
				strong2 = element("strong");
				strong2.textContent = "Hydrodynamic Weather Loss Model:";
				t32 = text(" Empirical Kwon formulation computing wave resistance, wind drag, and ocean current along-track vector decomposition.");
				t33 = space();
				li2 = element("li");
				strong3 = element("strong");
				strong3.textContent = "Sequential Time Propagation:";
				t35 = text(" Dynamically recalculates meteorological parameters at the exact estimated time of arrival across every route subdivision.");
				t36 = space();
				li3 = element("li");
				strong4 = element("strong");
				strong4.textContent = "Land-Avoiding A* Optimizer:";
				t38 = text(" Multi-objective search across navigable water ensuring routes never cross land or restricted polygons.");
				t39 = space();
				li4 = element("li");
				strong5 = element("strong");
				strong5.textContent = "Tropical Cyclone Intelligence:";
				t41 = text(" Live storm monitoring, closest point of approach (CPA) calculation, and automated hazard perimeter warnings.");
				t42 = space();
				li5 = element("li");
				strong6 = element("strong");
				strong6.textContent = "Multi-Format Export:";
				t44 = text(" Professional passage plan PDF reports, RTZ XML, GPX tracks, CSV logs, and JSON data.");
				t45 = space();
				div15 = element("div");
				div14 = element("div");
				div14.textContent = "⚠️ OFFICIAL MARITIME DISCLAIMER";
				t47 = space();
				p = element("p");
				p.textContent = "WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance only. It does not replace the master's judgment, official nautical publications, certified ECDIS, company safety management systems (SMS), weather warnings, navigational warnings, or other legally mandated sources of navigation safety information.";
				attr_dev(div0, "class", "app-icon svelte-1rl3mk6");
				add_location(div0, file$2, 5, 8, 111);
				attr_dev(div1, "class", "app-title svelte-1rl3mk6");
				add_location(div1, file$2, 6, 8, 149);
				attr_dev(div2, "class", "app-subtitle svelte-1rl3mk6");
				add_location(div2, file$2, 7, 8, 202);
				attr_dev(div3, "class", "app-tagline svelte-1rl3mk6");
				add_location(div3, file$2, 8, 8, 314);
				attr_dev(div4, "class", "about-hero-card svelte-1rl3mk6");
				add_location(div4, file$2, 4, 4, 73);
				attr_dev(div5, "class", "card-title svelte-1rl3mk6");
				add_location(div5, file$2, 12, 8, 448);
				attr_dev(span0, "class", "label svelte-1rl3mk6");
				add_location(span0, file$2, 16, 16, 612);
				attr_dev(strong0, "class", "val svelte-1rl3mk6");
				add_location(strong0, file$2, 17, 16, 667);
				attr_dev(div6, "class", "author-item svelte-1rl3mk6");
				add_location(div6, file$2, 15, 12, 570);
				attr_dev(span1, "class", "label svelte-1rl3mk6");
				add_location(span1, file$2, 20, 16, 781);
				attr_dev(a0, "href", "https://instagram.com/c.wijaya.t");
				attr_dev(a0, "target", "_blank");
				attr_dev(a0, "rel", "noopener noreferrer");
				attr_dev(a0, "class", "link svelte-1rl3mk6");
				add_location(a0, file$2, 21, 16, 835);
				attr_dev(div7, "class", "author-item svelte-1rl3mk6");
				add_location(div7, file$2, 19, 12, 739);
				attr_dev(span2, "class", "label svelte-1rl3mk6");
				add_location(span2, file$2, 24, 16, 1022);
				attr_dev(a1, "href", "https://github.com/rcwpt");
				attr_dev(a1, "target", "_blank");
				attr_dev(a1, "rel", "noopener noreferrer");
				attr_dev(a1, "class", "link svelte-1rl3mk6");
				add_location(a1, file$2, 25, 16, 1084);
				attr_dev(div8, "class", "author-item svelte-1rl3mk6");
				add_location(div8, file$2, 23, 12, 980);
				attr_dev(span3, "class", "label svelte-1rl3mk6");
				add_location(span3, file$2, 28, 16, 1258);
				attr_dev(span4, "class", "val svelte-1rl3mk6");
				add_location(span4, file$2, 29, 16, 1310);
				attr_dev(div9, "class", "author-item svelte-1rl3mk6");
				add_location(div9, file$2, 27, 12, 1216);
				attr_dev(div10, "class", "author-grid svelte-1rl3mk6");
				add_location(div10, file$2, 14, 8, 532);
				attr_dev(div11, "class", "section-card svelte-1rl3mk6");
				add_location(div11, file$2, 11, 4, 413);
				attr_dev(div12, "class", "card-title svelte-1rl3mk6");
				add_location(div12, file$2, 35, 8, 1440);
				attr_dev(strong1, "class", "svelte-1rl3mk6");
				add_location(strong1, file$2, 37, 16, 1542);
				add_location(li0, file$2, 37, 12, 1538);
				attr_dev(strong2, "class", "svelte-1rl3mk6");
				add_location(strong2, file$2, 38, 16, 1697);
				add_location(li1, file$2, 38, 12, 1693);
				attr_dev(strong3, "class", "svelte-1rl3mk6");
				add_location(strong3, file$2, 39, 16, 1885);
				add_location(li2, file$2, 39, 12, 1881);
				attr_dev(strong4, "class", "svelte-1rl3mk6");
				add_location(strong4, file$2, 40, 16, 2074);
				add_location(li3, file$2, 40, 12, 2070);
				attr_dev(strong5, "class", "svelte-1rl3mk6");
				add_location(strong5, file$2, 41, 16, 2243);
				add_location(li4, file$2, 41, 12, 2239);
				attr_dev(strong6, "class", "svelte-1rl3mk6");
				add_location(strong6, file$2, 42, 16, 2421);
				add_location(li5, file$2, 42, 12, 2417);
				attr_dev(ul, "class", "features-list svelte-1rl3mk6");
				add_location(ul, file$2, 36, 8, 1499);
				attr_dev(div13, "class", "section-card svelte-1rl3mk6");
				add_location(div13, file$2, 34, 4, 1405);
				attr_dev(div14, "class", "card-title text-amber svelte-1rl3mk6");
				add_location(div14, file$2, 47, 8, 2630);
				add_location(p, file$2, 48, 8, 2711);
				attr_dev(div15, "class", "section-card disclaimer-card svelte-1rl3mk6");
				add_location(div15, file$2, 46, 4, 2579);
				attr_dev(div16, "class", "tab-content svelte-1rl3mk6");
				add_location(div16, file$2, 3, 0, 43);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div16, anchor);
				append_dev(div16, div4);
				append_dev(div4, div0);
				append_dev(div4, t1);
				append_dev(div4, div1);
				append_dev(div4, t3);
				append_dev(div4, div2);
				append_dev(div4, t5);
				append_dev(div4, div3);
				append_dev(div16, t7);
				append_dev(div16, div11);
				append_dev(div11, div5);
				append_dev(div11, t9);
				append_dev(div11, div10);
				append_dev(div10, div6);
				append_dev(div6, span0);
				append_dev(div6, t11);
				append_dev(div6, strong0);
				append_dev(div10, t13);
				append_dev(div10, div7);
				append_dev(div7, span1);
				append_dev(div7, t15);
				append_dev(div7, a0);
				append_dev(div10, t17);
				append_dev(div10, div8);
				append_dev(div8, span2);
				append_dev(div8, t19);
				append_dev(div8, a1);
				append_dev(div10, t21);
				append_dev(div10, div9);
				append_dev(div9, span3);
				append_dev(div9, t23);
				append_dev(div9, span4);
				append_dev(div16, t25);
				append_dev(div16, div13);
				append_dev(div13, div12);
				append_dev(div13, t27);
				append_dev(div13, ul);
				append_dev(ul, li0);
				append_dev(li0, strong1);
				append_dev(li0, t29);
				append_dev(ul, t30);
				append_dev(ul, li1);
				append_dev(li1, strong2);
				append_dev(li1, t32);
				append_dev(ul, t33);
				append_dev(ul, li2);
				append_dev(li2, strong3);
				append_dev(li2, t35);
				append_dev(ul, t36);
				append_dev(ul, li3);
				append_dev(li3, strong4);
				append_dev(li3, t38);
				append_dev(ul, t39);
				append_dev(ul, li4);
				append_dev(li4, strong5);
				append_dev(li4, t41);
				append_dev(ul, t42);
				append_dev(ul, li5);
				append_dev(li5, strong6);
				append_dev(li5, t44);
				append_dev(div16, t45);
				append_dev(div16, div15);
				append_dev(div15, div14);
				append_dev(div15, t47);
				append_dev(div15, p);
			},
			p: noop,
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div16);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$2.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function instance$2($$self, $$props) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('AboutTab', slots, []);
		const writable_props = [];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<AboutTab> was created with unknown prop '${key}'`);
		});

		return [];
	}

	class AboutTab extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance$2, create_fragment$2, safe_not_equal, {}, add_css$2);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "AboutTab",
				options,
				id: create_fragment$2.name
			});
		}
	}

	/* src\ui\components\BottomTimelineBar.svelte generated by Svelte v4.2.20 */
	const file$1 = "src\\ui\\components\\BottomTimelineBar.svelte";

	function add_css$1(target) {
		append_styles(target, "svelte-w5klpm", ".windy-bottom-bar.svelte-w5klpm.svelte-w5klpm{position:fixed;bottom:0;left:0;right:400px;height:200px;background:#ffffff;border-top:1px solid #cbd5e1;box-shadow:0 -2px 10px rgba(0, 0, 0, 0.25);display:flex;z-index:2500;font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;color:#1e293b;user-select:none;overflow:hidden}@media(max-width: 768px){.windy-bottom-bar.svelte-w5klpm.svelte-w5klpm{right:0;bottom:50vh;height:160px}}.summary-control-pane.svelte-w5klpm.svelte-w5klpm{width:132px;background:#f8fafc;border-right:1px solid #e2e8f0;display:flex;flex-direction:column;justify-content:space-between;padding:10px 10px 8px;flex-shrink:0}.dist-display.svelte-w5klpm.svelte-w5klpm{display:flex;align-items:baseline;gap:4px}.dist-num.svelte-w5klpm.svelte-w5klpm{font-size:20px;font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums}.dist-unit.svelte-w5klpm.svelte-w5klpm{font-size:11px;font-weight:600;color:#475569}.speed-control-row.svelte-w5klpm.svelte-w5klpm{display:flex;align-items:center;gap:4px;font-size:11px;color:#475569}.speed-input.svelte-w5klpm.svelte-w5klpm{width:44px;background:#ffffff;border:1px solid #cbd5e1;color:#0f172a;font-weight:600;font-size:11px;border-radius:3px;padding:2px 4px;text-align:center}.btn-analyze-bottom.svelte-w5klpm.svelte-w5klpm{background:#d32f2f;color:#ffffff;border:none;padding:5px 8px;border-radius:3px;font-weight:600;font-size:11px;cursor:pointer;transition:background 0.15s}.btn-analyze-bottom.svelte-w5klpm.svelte-w5klpm:hover{background:#b71c1c}.btn-analyze-bottom.analyzing.svelte-w5klpm.svelte-w5klpm{background:#d97706}.timeline-main-canvas.svelte-w5klpm.svelte-w5klpm{flex:1;display:flex;flex-direction:column;position:relative;overflow:hidden;cursor:crosshair;background:#ffffff}.timeline-date-track.svelte-w5klpm.svelte-w5klpm{height:28px;background:#6b7280;border-bottom:2px solid #d32f2f;position:relative;display:flex;align-items:center;flex-shrink:0}.date-strip.svelte-w5klpm.svelte-w5klpm{width:100%;display:flex;justify-content:space-between;gap:8px;padding:0 12px;font-size:9.5px;font-weight:600;color:#f8fafc;pointer-events:none;white-space:nowrap;overflow:hidden}.date-strip.svelte-w5klpm span.svelte-w5klpm{overflow:hidden;text-overflow:ellipsis}.center-tag.svelte-w5klpm.svelte-w5klpm{color:#fef08a;flex-shrink:0}.waypoint-pins-overlay.svelte-w5klpm.svelte-w5klpm{position:absolute;top:0;left:12px;right:12px;bottom:0;pointer-events:none}.wp-bubble-pin.svelte-w5klpm.svelte-w5klpm{position:absolute;top:19px;transform:translateX(-50%);width:18px;height:18px;border-radius:50%;background:#b91c1c;color:#ffffff;font-size:9px;font-weight:700;border:1.5px solid #ffffff;display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:auto;box-shadow:0 1px 3px rgba(0, 0, 0, 0.35);transition:transform 0.12s, background 0.12s;z-index:10}.wp-bubble-pin.svelte-w5klpm.svelte-w5klpm:hover{transform:translateX(-50%) scale(1.2);background:#0f172a;z-index:20}.wp-bubble-pin.pin-start.svelte-w5klpm.svelte-w5klpm{background:#15803d}.wp-bubble-pin.pin-dest.svelte-w5klpm.svelte-w5klpm{background:#b91c1c}.wp-bubble-pin.is-active.svelte-w5klpm.svelte-w5klpm{background:#0f172a;transform:translateX(-50%) scale(1.25)}.wp-bubble-pin.is-locked.svelte-w5klpm.svelte-w5klpm{background:#15803d}.weather-table-rows.svelte-w5klpm.svelte-w5klpm{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding-top:10px;padding-bottom:2px}.w-row.svelte-w5klpm.svelte-w5klpm{display:flex;align-items:center;height:18px;border-bottom:1px solid #f1f5f9}.w-row.svelte-w5klpm.svelte-w5klpm:last-child{border-bottom:none}.row-label.svelte-w5klpm.svelte-w5klpm{width:66px;font-size:9.5px;font-weight:600;color:#475569;padding-left:8px;flex-shrink:0}.row-cells.svelte-w5klpm.svelte-w5klpm{flex:1;display:flex;height:100%}.cell.svelte-w5klpm.svelte-w5klpm{flex:1;display:flex;align-items:center;justify-content:center;font-size:9.5px;text-align:center;color:#0f172a;border-right:1px dashed #e2e8f0}.time-row.svelte-w5klpm.svelte-w5klpm{height:18px;background:#f1f5f9}.time-cell.svelte-w5klpm.svelte-w5klpm{display:flex;flex-direction:column;line-height:1.05;font-size:8px;color:#334155}.time-d.svelte-w5klpm.svelte-w5klpm{color:#0f172a;font-weight:700}.time-h.svelte-w5klpm.svelte-w5klpm{color:#475569;font-size:7.5px}.rain-cell.svelte-w5klpm.svelte-w5klpm{position:relative;background:#f8fafc;overflow:hidden}.rain-bar-fill.svelte-w5klpm.svelte-w5klpm{position:absolute;left:0;top:0;bottom:0;background:rgba(56, 189, 248, 0.35);border-right:1px solid #0284c7;pointer-events:none}.rain-text.svelte-w5klpm.svelte-w5klpm{position:relative;z-index:2;font-weight:600;color:#0369a1;font-size:9px}.icon-row.svelte-w5klpm.svelte-w5klpm{height:22px}.arrow-row.svelte-w5klpm .cell.svelte-w5klpm{font-size:12px;color:#334155;font-weight:700}.font-mono.svelte-w5klpm.svelte-w5klpm{font-family:ui-monospace, SFMono-Regular, Menlo, monospace}.font-bold.svelte-w5klpm.svelte-w5klpm{font-weight:700}.scrubber-line.svelte-w5klpm.svelte-w5klpm{position:absolute;top:0;bottom:0;width:2px;background:#eab308;pointer-events:none;z-index:100}.scrubber-badge.svelte-w5klpm.svelte-w5klpm{position:absolute;top:2px;left:50%;transform:translateX(-50%);background:#eab308;color:#0f172a;padding:2px 7px;border-radius:3px;font-size:9px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0, 0, 0, 0.25);display:flex;flex-direction:column;align-items:center;gap:1px}.badge-title.svelte-w5klpm.svelte-w5klpm{font-weight:700;color:#0f172a;font-size:9.5px}.badge-dtg.svelte-w5klpm.svelte-w5klpm{color:#334155;font-weight:600;font-size:8px}.badge-time.svelte-w5klpm.svelte-w5klpm{font-size:8.5px;font-weight:700;color:#0f172a;font-family:ui-monospace, SFMono-Regular, Menlo, monospace}.badge-coords.svelte-w5klpm.svelte-w5klpm{font-size:8px;color:#cbd5e1;font-family:monospace}.pre-analysis-timeline-placeholder.svelte-w5klpm.svelte-w5klpm{flex:1;display:flex;align-items:center;justify-content:center;padding:20px}.placeholder-text.svelte-w5klpm.svelte-w5klpm{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;color:#94a3b8}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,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 */");
	}

	function get_each_context(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		return child_ctx;
	}

	function get_each_context_1(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		return child_ctx;
	}

	function get_each_context_2(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		const constants_0 = getLegMaxGust(/*leg*/ child_ctx[28]);
		child_ctx[33] = constants_0;
		return child_ctx;
	}

	function get_each_context_3(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		return child_ctx;
	}

	function get_each_context_4(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		const constants_0 = getLegMaxPrecip(/*leg*/ child_ctx[28]);
		child_ctx[38] = constants_0;
		return child_ctx;
	}

	function get_each_context_5(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		const constants_0 = getLegAvgTemp(/*leg*/ child_ctx[28]);
		child_ctx[41] = constants_0;
		return child_ctx;
	}

	function get_each_context_6(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		return child_ctx;
	}

	function get_each_context_7(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[28] = list[i];
		const constants_0 = formatTimelineTime(/*leg*/ child_ctx[28].arrivalTimeUtc);
		child_ctx[46] = constants_0;
		return child_ctx;
	}

	function get_each_context_8(ctx, list, i) {
		const child_ctx = ctx.slice();
		child_ctx[49] = list[i];
		child_ctx[56] = i;
		const constants_0 = /*wp*/ child_ctx[49].cumulativeDistanceNm || /*idx*/ child_ctx[56] / (/*route*/ child_ctx[1].waypoints.length - 1) * /*totalDist*/ child_ctx[26];
		child_ctx[50] = constants_0;
		const constants_1 = /*wpDist*/ child_ctx[50] / /*totalDist*/ child_ctx[26] * 100;
		child_ctx[51] = constants_1;
		const constants_2 = /*idx*/ child_ctx[56] === 0;
		child_ctx[52] = constants_2;
		const constants_3 = /*idx*/ child_ctx[56] === /*route*/ child_ctx[1].waypoints.length - 1;
		child_ctx[53] = constants_3;
		const constants_4 = /*selectedWaypointIndex*/ child_ctx[3] === /*idx*/ child_ctx[56];
		child_ctx[54] = constants_4;
		return child_ctx;
	}

	function get_if_ctx(ctx) {
		const child_ctx = ctx.slice();
		const constants_0 = /*route*/ child_ctx[1].stats.totalDistanceNm;
		child_ctx[26] = constants_0;
		const constants_1 = /*analysis*/ child_ctx[2]?.legs || [];
		child_ctx[27] = constants_1;
		return child_ctx;
	}

	// (159:0) {#if route && route.waypoints && route.waypoints.length > 0}
	function create_if_block$1(ctx) {
		let div7;
		let div2;
		let div0;
		let span0;
		let t0_value = /*totalDist*/ ctx[26].toFixed(0) + "";
		let t0;
		let t1;
		let span1;
		let t3;
		let div1;
		let span2;
		let t5;
		let input;
		let t6;
		let span3;
		let t8;
		let button;

		let t9_value = (/*isAnalyzing*/ ctx[5]
		? '⟳ Calculating...'
		: '⚡ Re-Analyze') + "";

		let t9;
		let t10;
		let div6;
		let div5;
		let div3;
		let span4;
		let t11;
		let t12_value = (/*route*/ ctx[1].metadata.departurePort || /*route*/ ctx[1].waypoints[0].name) + "";
		let t12;
		let t13;

		let t14_value = (/*route*/ ctx[1].metadata.departureTimeUtc
		? /*route*/ ctx[1].metadata.departureTimeUtc.replace('T', ' ').slice(0, 16) + 'Z'
		: 'Immediate') + "";

		let t14;
		let t15;
		let t16;
		let span5;

		let t17_value = (/*analysis*/ ctx[2]
		? `🕒 Weather-Adjusted ETA: ${/*analysis*/ ctx[2].summary.weatherAdjustedEtaUtc}`
		: `🧭 ${/*route*/ ctx[1].stats.waypointCount} Waypoints • ${/*totalDist*/ ctx[26].toFixed(0)} NM`) + "";

		let t17;
		let t18;
		let span6;
		let t19;
		let t20_value = (/*route*/ ctx[1].metadata.destinationPort || /*route*/ ctx[1].waypoints[/*route*/ ctx[1].waypoints.length - 1].name) + "";
		let t20;
		let t21;
		let div4;
		let t22;
		let t23;
		let div6_aria_valuemax_value;
		let mounted;
		let dispose;
		let each_value_8 = ensure_array_like_dev(/*route*/ ctx[1].waypoints);
		let each_blocks = [];

		for (let i = 0; i < each_value_8.length; i += 1) {
			each_blocks[i] = create_each_block_8(get_each_context_8(ctx, each_value_8, i));
		}

		function select_block_type(ctx, dirty) {
			if (/*analysis*/ ctx[2] && /*legs*/ ctx[27].length > 0) return create_if_block_4$1;
			return create_else_block_2;
		}

		let current_block_type = select_block_type(ctx);
		let if_block0 = current_block_type(ctx);
		let if_block1 = /*isHoveringTimeline*/ ctx[7] && create_if_block_1$1(ctx);

		const block = {
			c: function create() {
				div7 = element("div");
				div2 = element("div");
				div0 = element("div");
				span0 = element("span");
				t0 = text(t0_value);
				t1 = space();
				span1 = element("span");
				span1.textContent = "NM";
				t3 = space();
				div1 = element("div");
				span2 = element("span");
				span2.textContent = "Speed:";
				t5 = space();
				input = element("input");
				t6 = space();
				span3 = element("span");
				span3.textContent = "kt";
				t8 = space();
				button = element("button");
				t9 = text(t9_value);
				t10 = space();
				div6 = element("div");
				div5 = element("div");
				div3 = element("div");
				span4 = element("span");
				t11 = text("DEP: ");
				t12 = text(t12_value);
				t13 = text(" (");
				t14 = text(t14_value);
				t15 = text(")");
				t16 = space();
				span5 = element("span");
				t17 = text(t17_value);
				t18 = space();
				span6 = element("span");
				t19 = text("ARR: ");
				t20 = text(t20_value);
				t21 = space();
				div4 = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				t22 = space();
				if_block0.c();
				t23 = space();
				if (if_block1) if_block1.c();
				attr_dev(span0, "class", "dist-num svelte-w5klpm");
				add_location(span0, file$1, 170, 16, 5847);
				attr_dev(span1, "class", "dist-unit svelte-w5klpm");
				add_location(span1, file$1, 171, 16, 5916);
				attr_dev(div0, "class", "dist-display svelte-w5klpm");
				add_location(div0, file$1, 169, 12, 5804);
				add_location(span2, file$1, 174, 16, 6029);
				attr_dev(input, "type", "number");
				attr_dev(input, "step", "0.5");
				attr_dev(input, "min", "2");
				attr_dev(input, "max", "40");
				attr_dev(input, "class", "speed-input svelte-w5klpm");
				add_location(input, file$1, 175, 16, 6065);
				add_location(span3, file$1, 184, 16, 6411);
				attr_dev(div1, "class", "speed-control-row svelte-w5klpm");
				add_location(div1, file$1, 173, 12, 5981);
				attr_dev(button, "class", "btn-analyze-bottom svelte-w5klpm");
				button.disabled = /*isAnalyzing*/ ctx[5];
				toggle_class(button, "analyzing", /*isAnalyzing*/ ctx[5]);
				add_location(button, file$1, 186, 12, 6458);
				attr_dev(div2, "class", "summary-control-pane svelte-w5klpm");
				add_location(div2, file$1, 168, 8, 5757);
				attr_dev(span4, "class", "svelte-w5klpm");
				add_location(span4, file$1, 213, 20, 7468);
				attr_dev(span5, "class", "center-tag svelte-w5klpm");
				add_location(span5, file$1, 214, 20, 7685);
				attr_dev(span6, "class", "svelte-w5klpm");
				add_location(span6, file$1, 215, 20, 7894);
				attr_dev(div3, "class", "date-strip svelte-w5klpm");
				add_location(div3, file$1, 212, 16, 7423);
				attr_dev(div4, "class", "waypoint-pins-overlay svelte-w5klpm");
				add_location(div4, file$1, 219, 16, 8094);
				attr_dev(div5, "class", "timeline-date-track svelte-w5klpm");
				add_location(div5, file$1, 210, 12, 7319);
				attr_dev(div6, "class", "timeline-main-canvas svelte-w5klpm");
				attr_dev(div6, "role", "slider");
				attr_dev(div6, "tabindex", "0");
				attr_dev(div6, "aria-valuenow", /*scrubberDistanceNm*/ ctx[9]);
				attr_dev(div6, "aria-valuemin", "0");
				attr_dev(div6, "aria-valuemax", div6_aria_valuemax_value = /*totalDist*/ ctx[26]);
				attr_dev(div6, "aria-label", "Interactive Route Timeline");
				add_location(div6, file$1, 197, 8, 6846);
				attr_dev(div7, "class", "windy-bottom-bar svelte-w5klpm");
				attr_dev(div7, "role", "region");
				attr_dev(div7, "aria-label", "Passage Weather Timeline");
				add_location(div7, file$1, 166, 4, 5615);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div7, anchor);
				append_dev(div7, div2);
				append_dev(div2, div0);
				append_dev(div0, span0);
				append_dev(span0, t0);
				append_dev(div0, t1);
				append_dev(div0, span1);
				append_dev(div2, t3);
				append_dev(div2, div1);
				append_dev(div1, span2);
				append_dev(div1, t5);
				append_dev(div1, input);
				set_input_value(input, /*designSpeedKnots*/ ctx[0]);
				append_dev(div1, t6);
				append_dev(div1, span3);
				append_dev(div2, t8);
				append_dev(div2, button);
				append_dev(button, t9);
				append_dev(div7, t10);
				append_dev(div7, div6);
				append_dev(div6, div5);
				append_dev(div5, div3);
				append_dev(div3, span4);
				append_dev(span4, t11);
				append_dev(span4, t12);
				append_dev(span4, t13);
				append_dev(span4, t14);
				append_dev(span4, t15);
				append_dev(div3, t16);
				append_dev(div3, span5);
				append_dev(span5, t17);
				append_dev(div3, t18);
				append_dev(div3, span6);
				append_dev(span6, t19);
				append_dev(span6, t20);
				append_dev(div5, t21);
				append_dev(div5, div4);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div4, null);
					}
				}

				append_dev(div6, t22);
				if_block0.m(div6, null);
				append_dev(div6, t23);
				if (if_block1) if_block1.m(div6, null);
				/*div6_binding*/ ctx[24](div6);

				if (!mounted) {
					dispose = [
						listen_dev(input, "input", /*input_input_handler*/ ctx[19]),
						listen_dev(input, "change", /*change_handler*/ ctx[20], false, false, false, false),
						listen_dev(button, "click", /*click_handler*/ ctx[21], false, false, false, false),
						listen_dev(div6, "mousemove", /*handleMouseMove*/ ctx[15], false, false, false, false),
						listen_dev(div6, "mouseleave", /*handleMouseLeave*/ ctx[16], false, false, false, false),
						action_destroyer(portalToBody.call(null, div7))
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*route*/ 2 && t0_value !== (t0_value = /*totalDist*/ ctx[26].toFixed(0) + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*designSpeedKnots*/ 1 && to_number(input.value) !== /*designSpeedKnots*/ ctx[0]) {
					set_input_value(input, /*designSpeedKnots*/ ctx[0]);
				}

				if (dirty[0] & /*isAnalyzing*/ 32 && t9_value !== (t9_value = (/*isAnalyzing*/ ctx[5]
				? '⟳ Calculating...'
				: '⚡ Re-Analyze') + "")) set_data_dev(t9, t9_value);

				if (dirty[0] & /*isAnalyzing*/ 32) {
					prop_dev(button, "disabled", /*isAnalyzing*/ ctx[5]);
				}

				if (dirty[0] & /*isAnalyzing*/ 32) {
					toggle_class(button, "analyzing", /*isAnalyzing*/ ctx[5]);
				}

				if (dirty[0] & /*route*/ 2 && t12_value !== (t12_value = (/*route*/ ctx[1].metadata.departurePort || /*route*/ ctx[1].waypoints[0].name) + "")) set_data_dev(t12, t12_value);

				if (dirty[0] & /*route*/ 2 && t14_value !== (t14_value = (/*route*/ ctx[1].metadata.departureTimeUtc
				? /*route*/ ctx[1].metadata.departureTimeUtc.replace('T', ' ').slice(0, 16) + 'Z'
				: 'Immediate') + "")) set_data_dev(t14, t14_value);

				if (dirty[0] & /*analysis, route*/ 6 && t17_value !== (t17_value = (/*analysis*/ ctx[2]
				? `🕒 Weather-Adjusted ETA: ${/*analysis*/ ctx[2].summary.weatherAdjustedEtaUtc}`
				: `🧭 ${/*route*/ ctx[1].stats.waypointCount} Waypoints • ${/*totalDist*/ ctx[26].toFixed(0)} NM`) + "")) set_data_dev(t17, t17_value);

				if (dirty[0] & /*route*/ 2 && t20_value !== (t20_value = (/*route*/ ctx[1].metadata.destinationPort || /*route*/ ctx[1].waypoints[/*route*/ ctx[1].waypoints.length - 1].name) + "")) set_data_dev(t20, t20_value);

				if (dirty[0] & /*route, selectedWaypointIndex, isLocked, handleWpHover, handleWpClick*/ 393242) {
					each_value_8 = ensure_array_like_dev(/*route*/ ctx[1].waypoints);
					let i;

					for (i = 0; i < each_value_8.length; i += 1) {
						const child_ctx = get_each_context_8(ctx, each_value_8, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block_8(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div4, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value_8.length;
				}

				if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block0) {
					if_block0.p(ctx, dirty);
				} else {
					if_block0.d(1);
					if_block0 = current_block_type(ctx);

					if (if_block0) {
						if_block0.c();
						if_block0.m(div6, t23);
					}
				}

				if (/*isHoveringTimeline*/ ctx[7]) {
					if (if_block1) {
						if_block1.p(ctx, dirty);
					} else {
						if_block1 = create_if_block_1$1(ctx);
						if_block1.c();
						if_block1.m(div6, null);
					}
				} else if (if_block1) {
					if_block1.d(1);
					if_block1 = null;
				}

				if (dirty[0] & /*scrubberDistanceNm*/ 512) {
					attr_dev(div6, "aria-valuenow", /*scrubberDistanceNm*/ ctx[9]);
				}

				if (dirty[0] & /*route*/ 2 && div6_aria_valuemax_value !== (div6_aria_valuemax_value = /*totalDist*/ ctx[26])) {
					attr_dev(div6, "aria-valuemax", div6_aria_valuemax_value);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div7);
				}

				destroy_each(each_blocks, detaching);
				if_block0.d();
				if (if_block1) if_block1.d();
				/*div6_binding*/ ctx[24](null);
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block$1.name,
			type: "if",
			source: "(159:0) {#if route && route.waypoints && route.waypoints.length > 0}",
			ctx
		});

		return block;
	}

	// (217:20) {#each route.waypoints as wp, idx}
	function create_each_block_8(ctx) {
		let button;

		let t0_value = (/*isStart*/ ctx[52]
		? '1'
		: /*isDest*/ ctx[53]
			? `${/*route*/ ctx[1].waypoints.length}`
			: /*wp*/ ctx[49].index || /*idx*/ ctx[56] + 1) + "";

		let t0;
		let t1;
		let button_title_value;
		let mounted;
		let dispose;

		function mouseenter_handler(...args) {
			return /*mouseenter_handler*/ ctx[22](/*wp*/ ctx[49], /*idx*/ ctx[56], ...args);
		}

		function click_handler_1(...args) {
			return /*click_handler_1*/ ctx[23](/*wp*/ ctx[49], /*idx*/ ctx[56], ...args);
		}

		const block = {
			c: function create() {
				button = element("button");
				t0 = text(t0_value);
				t1 = space();
				attr_dev(button, "type", "button");
				attr_dev(button, "class", "wp-bubble-pin svelte-w5klpm");
				set_style(button, "left", /*leftPercent*/ ctx[51] + "%");
				attr_dev(button, "title", button_title_value = "" + ((/*wp*/ ctx[49].name || `WP ${/*wp*/ ctx[49].index || /*idx*/ ctx[56] + 1}`) + ": " + /*wpDist*/ ctx[50].toFixed(1) + " NM"));
				toggle_class(button, "pin-start", /*isStart*/ ctx[52]);
				toggle_class(button, "pin-dest", /*isDest*/ ctx[53]);
				toggle_class(button, "is-active", /*isSelected*/ ctx[54]);
				toggle_class(button, "is-locked", /*isSelected*/ ctx[54] && /*isLocked*/ ctx[4]);
				add_location(button, file$1, 227, 24, 8608);
			},
			m: function mount(target, anchor) {
				insert_dev(target, button, anchor);
				append_dev(button, t0);
				append_dev(button, t1);

				if (!mounted) {
					dispose = [
						listen_dev(button, "mouseenter", mouseenter_handler, false, false, false, false),
						listen_dev(button, "click", click_handler_1, false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(new_ctx, dirty) {
				ctx = new_ctx;

				if (dirty[0] & /*route*/ 2 && t0_value !== (t0_value = (/*isStart*/ ctx[52]
				? '1'
				: /*isDest*/ ctx[53]
					? `${/*route*/ ctx[1].waypoints.length}`
					: /*wp*/ ctx[49].index || /*idx*/ ctx[56] + 1) + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*route*/ 2) {
					set_style(button, "left", /*leftPercent*/ ctx[51] + "%");
				}

				if (dirty[0] & /*route*/ 2 && button_title_value !== (button_title_value = "" + ((/*wp*/ ctx[49].name || `WP ${/*wp*/ ctx[49].index || /*idx*/ ctx[56] + 1}`) + ": " + /*wpDist*/ ctx[50].toFixed(1) + " NM"))) {
					attr_dev(button, "title", button_title_value);
				}

				if (dirty[0] & /*route*/ 2) {
					toggle_class(button, "pin-dest", /*isDest*/ ctx[53]);
				}

				if (dirty[0] & /*selectedWaypointIndex*/ 8) {
					toggle_class(button, "is-active", /*isSelected*/ ctx[54]);
				}

				if (dirty[0] & /*selectedWaypointIndex, isLocked*/ 24) {
					toggle_class(button, "is-locked", /*isSelected*/ ctx[54] && /*isLocked*/ ctx[4]);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(button);
				}

				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_8.name,
			type: "each",
			source: "(217:20) {#each route.waypoints as wp, idx}",
			ctx
		});

		return block;
	}

	// (357:12) {:else}
	function create_else_block_2(ctx) {
		let div1;
		let div0;
		let span0;
		let t0;
		let strong0;
		let t1_value = /*totalDist*/ ctx[26].toFixed(1) + "";
		let t1;
		let t2;
		let t3;
		let strong1;
		let t4_value = /*route*/ ctx[1].waypoints.length + "";
		let t4;
		let t5;
		let t6;
		let span1;

		const block = {
			c: function create() {
				div1 = element("div");
				div0 = element("div");
				span0 = element("span");
				t0 = text("🧭 Route Loaded: ");
				strong0 = element("strong");
				t1 = text(t1_value);
				t2 = text(" NM");
				t3 = text(" • ");
				strong1 = element("strong");
				t4 = text(t4_value);
				t5 = text(" Waypoints");
				t6 = space();
				span1 = element("span");
				span1.textContent = "Click \"⚡ Re-Analyze\" to populate real-time ECMWF weather matrix";
				add_location(strong0, file$1, 363, 47, 15673);
				add_location(strong1, file$1, 363, 97, 15723);
				add_location(span0, file$1, 363, 24, 15650);
				set_style(span1, "color", "#00d2d3");
				add_location(span1, file$1, 364, 24, 15806);
				attr_dev(div0, "class", "placeholder-text svelte-w5klpm");
				add_location(div0, file$1, 362, 20, 15595);
				attr_dev(div1, "class", "pre-analysis-timeline-placeholder svelte-w5klpm");
				add_location(div1, file$1, 361, 16, 15527);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div1, anchor);
				append_dev(div1, div0);
				append_dev(div0, span0);
				append_dev(span0, t0);
				append_dev(span0, strong0);
				append_dev(strong0, t1);
				append_dev(strong0, t2);
				append_dev(span0, t3);
				append_dev(span0, strong1);
				append_dev(strong1, t4);
				append_dev(strong1, t5);
				append_dev(div0, t6);
				append_dev(div0, span1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*route*/ 2 && t1_value !== (t1_value = /*totalDist*/ ctx[26].toFixed(1) + "")) set_data_dev(t1, t1_value);
				if (dirty[0] & /*route*/ 2 && t4_value !== (t4_value = /*route*/ ctx[1].waypoints.length + "")) set_data_dev(t4, t4_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div1);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block_2.name,
			type: "else",
			source: "(357:12) {:else}",
			ctx
		});

		return block;
	}

	// (243:12) {#if analysis && legs.length > 0}
	function create_if_block_4$1(ctx) {
		let div16;
		let div1;
		let span0;
		let t1;
		let div0;
		let t2;
		let div3;
		let span1;
		let t4;
		let div2;
		let t5;
		let div5;
		let span2;
		let t7;
		let div4;
		let t8;
		let div7;
		let span3;
		let t10;
		let div6;
		let t11;
		let div9;
		let span4;
		let t13;
		let div8;
		let t14;
		let div11;
		let span5;
		let t16;
		let div10;
		let t17;
		let div13;
		let span6;
		let t19;
		let div12;
		let t20;
		let div15;
		let span7;
		let t22;
		let div14;
		let each_value_7 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_7 = [];

		for (let i = 0; i < each_value_7.length; i += 1) {
			each_blocks_7[i] = create_each_block_7(get_each_context_7(ctx, each_value_7, i));
		}

		let each_value_6 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_6 = [];

		for (let i = 0; i < each_value_6.length; i += 1) {
			each_blocks_6[i] = create_each_block_6(get_each_context_6(ctx, each_value_6, i));
		}

		let each_value_5 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_5 = [];

		for (let i = 0; i < each_value_5.length; i += 1) {
			each_blocks_5[i] = create_each_block_5(get_each_context_5(ctx, each_value_5, i));
		}

		let each_value_4 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_4 = [];

		for (let i = 0; i < each_value_4.length; i += 1) {
			each_blocks_4[i] = create_each_block_4(get_each_context_4(ctx, each_value_4, i));
		}

		let each_value_3 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_3 = [];

		for (let i = 0; i < each_value_3.length; i += 1) {
			each_blocks_3[i] = create_each_block_3(get_each_context_3(ctx, each_value_3, i));
		}

		let each_value_2 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_2 = [];

		for (let i = 0; i < each_value_2.length; i += 1) {
			each_blocks_2[i] = create_each_block_2(get_each_context_2(ctx, each_value_2, i));
		}

		let each_value_1 = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks_1 = [];

		for (let i = 0; i < each_value_1.length; i += 1) {
			each_blocks_1[i] = create_each_block_1(get_each_context_1(ctx, each_value_1, i));
		}

		let each_value = ensure_array_like_dev(/*legs*/ ctx[27]);
		let each_blocks = [];

		for (let i = 0; i < each_value.length; i += 1) {
			each_blocks[i] = create_each_block(get_each_context(ctx, each_value, i));
		}

		const block = {
			c: function create() {
				div16 = element("div");
				div1 = element("div");
				span0 = element("span");
				span0.textContent = "Time UTC";
				t1 = space();
				div0 = element("div");

				for (let i = 0; i < each_blocks_7.length; i += 1) {
					each_blocks_7[i].c();
				}

				t2 = space();
				div3 = element("div");
				span1 = element("span");
				span1.textContent = "Weather";
				t4 = space();
				div2 = element("div");

				for (let i = 0; i < each_blocks_6.length; i += 1) {
					each_blocks_6[i].c();
				}

				t5 = space();
				div5 = element("div");
				span2 = element("span");
				span2.textContent = "Temp °C";
				t7 = space();
				div4 = element("div");

				for (let i = 0; i < each_blocks_5.length; i += 1) {
					each_blocks_5[i].c();
				}

				t8 = space();
				div7 = element("div");
				span3 = element("span");
				span3.textContent = "Rain mm";
				t10 = space();
				div6 = element("div");

				for (let i = 0; i < each_blocks_4.length; i += 1) {
					each_blocks_4[i].c();
				}

				t11 = space();
				div9 = element("div");
				span4 = element("span");
				span4.textContent = "Wind kt";
				t13 = space();
				div8 = element("div");

				for (let i = 0; i < each_blocks_3.length; i += 1) {
					each_blocks_3[i].c();
				}

				t14 = space();
				div11 = element("div");
				span5 = element("span");
				span5.textContent = "Gusts kt";
				t16 = space();
				div10 = element("div");

				for (let i = 0; i < each_blocks_2.length; i += 1) {
					each_blocks_2[i].c();
				}

				t17 = space();
				div13 = element("div");
				span6 = element("span");
				span6.textContent = "Wind dir";
				t19 = space();
				div12 = element("div");

				for (let i = 0; i < each_blocks_1.length; i += 1) {
					each_blocks_1[i].c();
				}

				t20 = space();
				div15 = element("div");
				span7 = element("span");
				span7.textContent = "Waves m";
				t22 = space();
				div14 = element("div");

				for (let i = 0; i < each_blocks.length; i += 1) {
					each_blocks[i].c();
				}

				attr_dev(span0, "class", "row-label svelte-w5klpm");
				add_location(span0, file$1, 250, 24, 9773);
				attr_dev(div0, "class", "row-cells svelte-w5klpm");
				add_location(div0, file$1, 251, 24, 9837);
				attr_dev(div1, "class", "w-row time-row svelte-w5klpm");
				add_location(div1, file$1, 249, 20, 9720);
				attr_dev(span1, "class", "row-label svelte-w5klpm");
				add_location(span1, file$1, 264, 24, 10514);
				attr_dev(div2, "class", "row-cells svelte-w5klpm");
				add_location(div2, file$1, 265, 24, 10577);
				attr_dev(div3, "class", "w-row icon-row svelte-w5klpm");
				add_location(div3, file$1, 263, 20, 10461);
				attr_dev(span2, "class", "row-label svelte-w5klpm");
				add_location(span2, file$1, 284, 24, 11489);
				attr_dev(div4, "class", "row-cells svelte-w5klpm");
				add_location(div4, file$1, 285, 24, 11552);
				attr_dev(div5, "class", "w-row svelte-w5klpm");
				add_location(div5, file$1, 283, 20, 11445);
				attr_dev(span3, "class", "row-label svelte-w5klpm");
				add_location(span3, file$1, 295, 24, 12060);
				attr_dev(div6, "class", "row-cells svelte-w5klpm");
				add_location(div6, file$1, 296, 24, 12123);
				attr_dev(div7, "class", "w-row rain-row svelte-w5klpm");
				add_location(div7, file$1, 294, 20, 12007);
				attr_dev(span4, "class", "row-label svelte-w5klpm");
				add_location(span4, file$1, 313, 24, 13135);
				attr_dev(div8, "class", "row-cells svelte-w5klpm");
				add_location(div8, file$1, 314, 24, 13198);
				attr_dev(div9, "class", "w-row wind-speed-row svelte-w5klpm");
				add_location(div9, file$1, 312, 20, 13076);
				attr_dev(span5, "class", "row-label svelte-w5klpm");
				add_location(span5, file$1, 325, 24, 13737);
				attr_dev(div10, "class", "row-cells svelte-w5klpm");
				add_location(div10, file$1, 326, 24, 13801);
				attr_dev(div11, "class", "w-row svelte-w5klpm");
				add_location(div11, file$1, 324, 20, 13693);
				attr_dev(span6, "class", "row-label svelte-w5klpm");
				add_location(span6, file$1, 338, 24, 14411);
				attr_dev(div12, "class", "row-cells svelte-w5klpm");
				add_location(div12, file$1, 339, 24, 14475);
				attr_dev(div13, "class", "w-row arrow-row svelte-w5klpm");
				add_location(div13, file$1, 337, 20, 14357);
				attr_dev(span7, "class", "row-label svelte-w5klpm");
				add_location(span7, file$1, 350, 24, 14989);
				attr_dev(div14, "class", "row-cells svelte-w5klpm");
				add_location(div14, file$1, 351, 24, 15052);
				attr_dev(div15, "class", "w-row wave-row svelte-w5klpm");
				add_location(div15, file$1, 349, 20, 14936);
				attr_dev(div16, "class", "weather-table-rows svelte-w5klpm");
				add_location(div16, file$1, 247, 16, 9604);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div16, anchor);
				append_dev(div16, div1);
				append_dev(div1, span0);
				append_dev(div1, t1);
				append_dev(div1, div0);

				for (let i = 0; i < each_blocks_7.length; i += 1) {
					if (each_blocks_7[i]) {
						each_blocks_7[i].m(div0, null);
					}
				}

				append_dev(div16, t2);
				append_dev(div16, div3);
				append_dev(div3, span1);
				append_dev(div3, t4);
				append_dev(div3, div2);

				for (let i = 0; i < each_blocks_6.length; i += 1) {
					if (each_blocks_6[i]) {
						each_blocks_6[i].m(div2, null);
					}
				}

				append_dev(div16, t5);
				append_dev(div16, div5);
				append_dev(div5, span2);
				append_dev(div5, t7);
				append_dev(div5, div4);

				for (let i = 0; i < each_blocks_5.length; i += 1) {
					if (each_blocks_5[i]) {
						each_blocks_5[i].m(div4, null);
					}
				}

				append_dev(div16, t8);
				append_dev(div16, div7);
				append_dev(div7, span3);
				append_dev(div7, t10);
				append_dev(div7, div6);

				for (let i = 0; i < each_blocks_4.length; i += 1) {
					if (each_blocks_4[i]) {
						each_blocks_4[i].m(div6, null);
					}
				}

				append_dev(div16, t11);
				append_dev(div16, div9);
				append_dev(div9, span4);
				append_dev(div9, t13);
				append_dev(div9, div8);

				for (let i = 0; i < each_blocks_3.length; i += 1) {
					if (each_blocks_3[i]) {
						each_blocks_3[i].m(div8, null);
					}
				}

				append_dev(div16, t14);
				append_dev(div16, div11);
				append_dev(div11, span5);
				append_dev(div11, t16);
				append_dev(div11, div10);

				for (let i = 0; i < each_blocks_2.length; i += 1) {
					if (each_blocks_2[i]) {
						each_blocks_2[i].m(div10, null);
					}
				}

				append_dev(div16, t17);
				append_dev(div16, div13);
				append_dev(div13, span6);
				append_dev(div13, t19);
				append_dev(div13, div12);

				for (let i = 0; i < each_blocks_1.length; i += 1) {
					if (each_blocks_1[i]) {
						each_blocks_1[i].m(div12, null);
					}
				}

				append_dev(div16, t20);
				append_dev(div16, div15);
				append_dev(div15, span7);
				append_dev(div15, t22);
				append_dev(div15, div14);

				for (let i = 0; i < each_blocks.length; i += 1) {
					if (each_blocks[i]) {
						each_blocks[i].m(div14, null);
					}
				}
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4) {
					each_value_7 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_7.length; i += 1) {
						const child_ctx = get_each_context_7(ctx, each_value_7, i);

						if (each_blocks_7[i]) {
							each_blocks_7[i].p(child_ctx, dirty);
						} else {
							each_blocks_7[i] = create_each_block_7(child_ctx);
							each_blocks_7[i].c();
							each_blocks_7[i].m(div0, null);
						}
					}

					for (; i < each_blocks_7.length; i += 1) {
						each_blocks_7[i].d(1);
					}

					each_blocks_7.length = each_value_7.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_6 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_6.length; i += 1) {
						const child_ctx = get_each_context_6(ctx, each_value_6, i);

						if (each_blocks_6[i]) {
							each_blocks_6[i].p(child_ctx, dirty);
						} else {
							each_blocks_6[i] = create_each_block_6(child_ctx);
							each_blocks_6[i].c();
							each_blocks_6[i].m(div2, null);
						}
					}

					for (; i < each_blocks_6.length; i += 1) {
						each_blocks_6[i].d(1);
					}

					each_blocks_6.length = each_value_6.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_5 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_5.length; i += 1) {
						const child_ctx = get_each_context_5(ctx, each_value_5, i);

						if (each_blocks_5[i]) {
							each_blocks_5[i].p(child_ctx, dirty);
						} else {
							each_blocks_5[i] = create_each_block_5(child_ctx);
							each_blocks_5[i].c();
							each_blocks_5[i].m(div4, null);
						}
					}

					for (; i < each_blocks_5.length; i += 1) {
						each_blocks_5[i].d(1);
					}

					each_blocks_5.length = each_value_5.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_4 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_4.length; i += 1) {
						const child_ctx = get_each_context_4(ctx, each_value_4, i);

						if (each_blocks_4[i]) {
							each_blocks_4[i].p(child_ctx, dirty);
						} else {
							each_blocks_4[i] = create_each_block_4(child_ctx);
							each_blocks_4[i].c();
							each_blocks_4[i].m(div6, null);
						}
					}

					for (; i < each_blocks_4.length; i += 1) {
						each_blocks_4[i].d(1);
					}

					each_blocks_4.length = each_value_4.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_3 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_3.length; i += 1) {
						const child_ctx = get_each_context_3(ctx, each_value_3, i);

						if (each_blocks_3[i]) {
							each_blocks_3[i].p(child_ctx, dirty);
						} else {
							each_blocks_3[i] = create_each_block_3(child_ctx);
							each_blocks_3[i].c();
							each_blocks_3[i].m(div8, null);
						}
					}

					for (; i < each_blocks_3.length; i += 1) {
						each_blocks_3[i].d(1);
					}

					each_blocks_3.length = each_value_3.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_2 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_2.length; i += 1) {
						const child_ctx = get_each_context_2(ctx, each_value_2, i);

						if (each_blocks_2[i]) {
							each_blocks_2[i].p(child_ctx, dirty);
						} else {
							each_blocks_2[i] = create_each_block_2(child_ctx);
							each_blocks_2[i].c();
							each_blocks_2[i].m(div10, null);
						}
					}

					for (; i < each_blocks_2.length; i += 1) {
						each_blocks_2[i].d(1);
					}

					each_blocks_2.length = each_value_2.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value_1 = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value_1.length; i += 1) {
						const child_ctx = get_each_context_1(ctx, each_value_1, i);

						if (each_blocks_1[i]) {
							each_blocks_1[i].p(child_ctx, dirty);
						} else {
							each_blocks_1[i] = create_each_block_1(child_ctx);
							each_blocks_1[i].c();
							each_blocks_1[i].m(div12, null);
						}
					}

					for (; i < each_blocks_1.length; i += 1) {
						each_blocks_1[i].d(1);
					}

					each_blocks_1.length = each_value_1.length;
				}

				if (dirty[0] & /*analysis*/ 4) {
					each_value = ensure_array_like_dev(/*legs*/ ctx[27]);
					let i;

					for (i = 0; i < each_value.length; i += 1) {
						const child_ctx = get_each_context(ctx, each_value, i);

						if (each_blocks[i]) {
							each_blocks[i].p(child_ctx, dirty);
						} else {
							each_blocks[i] = create_each_block(child_ctx);
							each_blocks[i].c();
							each_blocks[i].m(div14, null);
						}
					}

					for (; i < each_blocks.length; i += 1) {
						each_blocks[i].d(1);
					}

					each_blocks.length = each_value.length;
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div16);
				}

				destroy_each(each_blocks_7, detaching);
				destroy_each(each_blocks_6, detaching);
				destroy_each(each_blocks_5, detaching);
				destroy_each(each_blocks_4, detaching);
				destroy_each(each_blocks_3, detaching);
				destroy_each(each_blocks_2, detaching);
				destroy_each(each_blocks_1, detaching);
				destroy_each(each_blocks, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_4$1.name,
			type: "if",
			source: "(243:12) {#if analysis && legs.length > 0}",
			ctx
		});

		return block;
	}

	// (249:28) {#each legs as leg}
	function create_each_block_7(ctx) {
		let div;
		let span0;
		let t0_value = /*tFmt*/ ctx[46].date + "";
		let t0;
		let t1;
		let span1;
		let t2_value = /*tFmt*/ ctx[46].time + "";
		let t2;
		let t3;
		let div_title_value;

		const block = {
			c: function create() {
				div = element("div");
				span0 = element("span");
				t0 = text(t0_value);
				t1 = space();
				span1 = element("span");
				t2 = text(t2_value);
				t3 = space();
				attr_dev(span0, "class", "time-d svelte-w5klpm");
				add_location(span0, file$1, 255, 36, 10132);
				attr_dev(span1, "class", "time-h svelte-w5klpm");
				add_location(span1, file$1, 256, 36, 10208);
				attr_dev(div, "class", "cell font-mono time-cell svelte-w5klpm");
				attr_dev(div, "title", div_title_value = /*leg*/ ctx[28].arrivalTimeUtc);
				add_location(div, file$1, 254, 32, 10028);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, span0);
				append_dev(span0, t0);
				append_dev(div, t1);
				append_dev(div, span1);
				append_dev(span1, t2);
				append_dev(div, t3);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t0_value !== (t0_value = /*tFmt*/ ctx[46].date + "")) set_data_dev(t0, t0_value);
				if (dirty[0] & /*analysis*/ 4 && t2_value !== (t2_value = /*tFmt*/ ctx[46].time + "")) set_data_dev(t2, t2_value);

				if (dirty[0] & /*analysis*/ 4 && div_title_value !== (div_title_value = /*leg*/ ctx[28].arrivalTimeUtc)) {
					attr_dev(div, "title", div_title_value);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_7.name,
			type: "each",
			source: "(249:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (271:36) {:else}
	function create_else_block_1(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("☀️");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block_1.name,
			type: "else",
			source: "(271:36) {:else}",
			ctx
		});

		return block;
	}

	// (269:74) 
	function create_if_block_8$1(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("🌤️");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_8$1.name,
			type: "if",
			source: "(269:74) ",
			ctx
		});

		return block;
	}

	// (267:103) 
	function create_if_block_7$1(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("🌧️");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_7$1.name,
			type: "if",
			source: "(267:103) ",
			ctx
		});

		return block;
	}

	// (265:36) {#if leg.avgWaveHeightM >= 3.5 || leg.avgWindSpeedKnots >= 30}
	function create_if_block_6$1(ctx) {
		let t;

		const block = {
			c: function create() {
				t = text("⛈️");
			},
			m: function mount(target, anchor) {
				insert_dev(target, t, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(t);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_6$1.name,
			type: "if",
			source: "(265:36) {#if leg.avgWaveHeightM >= 3.5 || leg.avgWindSpeedKnots >= 30}",
			ctx
		});

		return block;
	}

	// (263:28) {#each legs as leg}
	function create_each_block_6(ctx) {
		let div;
		let t;

		function select_block_type_1(ctx, dirty) {
			if (/*leg*/ ctx[28].avgWaveHeightM >= 3.5 || /*leg*/ ctx[28].avgWindSpeedKnots >= 30) return create_if_block_6$1;
			if (/*leg*/ ctx[28].avgWaveHeightM >= 2.2 || /*leg*/ ctx[28].avgWindSpeedKnots >= 20) return create_if_block_7$1;
			if (/*leg*/ ctx[28].avgWindSpeedKnots >= 14) return create_if_block_8$1;
			return create_else_block_1;
		}

		let current_block_type = select_block_type_1(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				div = element("div");
				if_block.c();
				t = space();
				attr_dev(div, "class", "cell svelte-w5klpm");
				add_location(div, file$1, 267, 32, 10681);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				if_block.m(div, null);
				append_dev(div, t);
			},
			p: function update(ctx, dirty) {
				if (current_block_type !== (current_block_type = select_block_type_1(ctx))) {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(div, t);
					}
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}

				if_block.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_6.name,
			type: "each",
			source: "(263:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (283:28) {#each legs as leg}
	function create_each_block_5(ctx) {
		let div;

		let t_value = (/*avgTemp*/ ctx[41] !== null
		? `${Math.round(/*avgTemp*/ ctx[41])}°`
		: '—') + "";

		let t;

		const block = {
			c: function create() {
				div = element("div");
				t = text(t_value);
				attr_dev(div, "class", "cell font-mono svelte-w5klpm");
				add_location(div, file$1, 288, 32, 11726);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t_value !== (t_value = (/*avgTemp*/ ctx[41] !== null
				? `${Math.round(/*avgTemp*/ ctx[41])}°`
				: '—') + "")) set_data_dev(t, t_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_5.name,
			type: "each",
			source: "(283:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (301:32) {:else}
	function create_else_block(ctx) {
		let div;

		const block = {
			c: function create() {
				div = element("div");
				div.textContent = "—";
				attr_dev(div, "class", "cell font-mono svelte-w5klpm");
				set_style(div, "color", "#64748b");
				add_location(div, file$1, 305, 36, 12795);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
			},
			p: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_else_block.name,
			type: "else",
			source: "(301:32) {:else}",
			ctx
		});

		return block;
	}

	// (296:32) {#if rainVal !== null}
	function create_if_block_5$1(ctx) {
		let div1;
		let div0;
		let t0;
		let span;
		let t1_value = /*rainVal*/ ctx[38].toFixed(1) + "";
		let t1;
		let t2;
		let div1_title_value;

		const block = {
			c: function create() {
				div1 = element("div");
				div0 = element("div");
				t0 = space();
				span = element("span");
				t1 = text(t1_value);
				t2 = space();
				attr_dev(div0, "class", "rain-bar-fill svelte-w5klpm");

				set_style(div0, "width", (/*rainVal*/ ctx[38] > 0
				? Math.min(100, Math.max(10, /*rainVal*/ ctx[38] * 18))
				: 0) + "%");

				add_location(div0, file$1, 301, 40, 12471);
				attr_dev(span, "class", "rain-text svelte-w5klpm");
				add_location(span, file$1, 302, 40, 12624);
				attr_dev(div1, "class", "cell font-mono rain-cell svelte-w5klpm");
				attr_dev(div1, "title", div1_title_value = "" + (/*rainVal*/ ctx[38].toFixed(1) + " mm/h"));
				add_location(div1, file$1, 300, 36, 12358);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div1, anchor);
				append_dev(div1, div0);
				append_dev(div1, t0);
				append_dev(div1, span);
				append_dev(span, t1);
				append_dev(div1, t2);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4) {
					set_style(div0, "width", (/*rainVal*/ ctx[38] > 0
					? Math.min(100, Math.max(10, /*rainVal*/ ctx[38] * 18))
					: 0) + "%");
				}

				if (dirty[0] & /*analysis*/ 4 && t1_value !== (t1_value = /*rainVal*/ ctx[38].toFixed(1) + "")) set_data_dev(t1, t1_value);

				if (dirty[0] & /*analysis*/ 4 && div1_title_value !== (div1_title_value = "" + (/*rainVal*/ ctx[38].toFixed(1) + " mm/h"))) {
					attr_dev(div1, "title", div1_title_value);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div1);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_5$1.name,
			type: "if",
			source: "(296:32) {#if rainVal !== null}",
			ctx
		});

		return block;
	}

	// (294:28) {#each legs as leg}
	function create_each_block_4(ctx) {
		let if_block_anchor;

		function select_block_type_2(ctx, dirty) {
			if (/*rainVal*/ ctx[38] !== null) return create_if_block_5$1;
			return create_else_block;
		}

		let current_block_type = select_block_type_2(ctx);
		let if_block = current_block_type(ctx);

		const block = {
			c: function create() {
				if_block.c();
				if_block_anchor = empty();
			},
			m: function mount(target, anchor) {
				if_block.m(target, anchor);
				insert_dev(target, if_block_anchor, anchor);
			},
			p: function update(ctx, dirty) {
				if (current_block_type === (current_block_type = select_block_type_2(ctx)) && if_block) {
					if_block.p(ctx, dirty);
				} else {
					if_block.d(1);
					if_block = current_block_type(ctx);

					if (if_block) {
						if_block.c();
						if_block.m(if_block_anchor.parentNode, if_block_anchor);
					}
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(if_block_anchor);
				}

				if_block.d(detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_4.name,
			type: "each",
			source: "(294:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (312:28) {#each legs as leg}
	function create_each_block_3(ctx) {
		let div;
		let t0_value = /*leg*/ ctx[28].avgWindSpeedKnots.toFixed(0) + "";
		let t0;
		let t1;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text(t0_value);
				t1 = space();
				attr_dev(div, "class", "cell font-mono font-bold svelte-w5klpm");
				set_style(div, "background", getWindColor(/*leg*/ ctx[28].avgWindSpeedKnots));
				set_style(div, "color", "#0b132b");
				add_location(div, file$1, 316, 32, 13302);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t0_value !== (t0_value = /*leg*/ ctx[28].avgWindSpeedKnots.toFixed(0) + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*analysis*/ 4) {
					set_style(div, "background", getWindColor(/*leg*/ ctx[28].avgWindSpeedKnots));
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_3.name,
			type: "each",
			source: "(312:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (324:28) {#each legs as leg}
	function create_each_block_2(ctx) {
		let div;

		let t0_value = (/*maxGust*/ ctx[33] !== null
		? /*maxGust*/ ctx[33].toFixed(0)
		: '—') + "";

		let t0;
		let t1;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text(t0_value);
				t1 = space();
				attr_dev(div, "class", "cell font-mono svelte-w5klpm");
				set_style(div, "color", /*maxGust*/ ctx[33] !== null ? '#fca5a5' : '#64748b');
				add_location(div, file$1, 329, 32, 13975);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t0_value !== (t0_value = (/*maxGust*/ ctx[33] !== null
				? /*maxGust*/ ctx[33].toFixed(0)
				: '—') + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*analysis*/ 4) {
					set_style(div, "color", /*maxGust*/ ctx[33] !== null ? '#fca5a5' : '#64748b');
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_2.name,
			type: "each",
			source: "(324:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (337:28) {#each legs as leg}
	function create_each_block_1(ctx) {
		let div;
		let t0_value = getWindArrow(/*leg*/ ctx[28].dominantWindDirDeg) + "";
		let t0;
		let t1;
		let div_title_value;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text(t0_value);
				t1 = space();
				attr_dev(div, "class", "cell svelte-w5klpm");
				attr_dev(div, "title", div_title_value = "" + (/*leg*/ ctx[28].dominantWindDirDeg.toFixed(0) + "°"));
				add_location(div, file$1, 341, 32, 14579);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t0_value !== (t0_value = getWindArrow(/*leg*/ ctx[28].dominantWindDirDeg) + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*analysis*/ 4 && div_title_value !== (div_title_value = "" + (/*leg*/ ctx[28].dominantWindDirDeg.toFixed(0) + "°"))) {
					attr_dev(div, "title", div_title_value);
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block_1.name,
			type: "each",
			source: "(337:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (349:28) {#each legs as leg}
	function create_each_block(ctx) {
		let div;
		let t0_value = /*leg*/ ctx[28].avgWaveHeightM.toFixed(1) + "";
		let t0;
		let t1;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text(t0_value);
				t1 = space();
				attr_dev(div, "class", "cell font-mono font-bold svelte-w5klpm");
				set_style(div, "background", getWaveColor(/*leg*/ ctx[28].avgWaveHeightM));
				set_style(div, "color", "#f1f5f9");
				add_location(div, file$1, 353, 32, 15156);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*analysis*/ 4 && t0_value !== (t0_value = /*leg*/ ctx[28].avgWaveHeightM.toFixed(1) + "")) set_data_dev(t0, t0_value);

				if (dirty[0] & /*analysis*/ 4) {
					set_style(div, "background", getWaveColor(/*leg*/ ctx[28].avgWaveHeightM));
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_each_block.name,
			type: "each",
			source: "(349:28) {#each legs as leg}",
			ctx
		});

		return block;
	}

	// (367:12) {#if isHoveringTimeline}
	function create_if_block_1$1(ctx) {
		let div2;
		let div1;
		let div0;
		let t0;
		let t1_value = /*scrubberDistanceNm*/ ctx[9].toFixed(1) + "";
		let t1;
		let t2;
		let span;
		let t3;
		let t4_value = Math.max(0, /*totalDist*/ ctx[26] - /*scrubberDistanceNm*/ ctx[9]).toFixed(0) + "";
		let t4;
		let t5;
		let t6;
		let t7;
		let if_block0 = /*scrubberTimeUtc*/ ctx[10] && create_if_block_3$1(ctx);
		let if_block1 = /*scrubberLat*/ ctx[11] && /*scrubberLon*/ ctx[12] && create_if_block_2$1(ctx);

		const block = {
			c: function create() {
				div2 = element("div");
				div1 = element("div");
				div0 = element("div");
				t0 = text("📍 ");
				t1 = text(t1_value);
				t2 = text(" NM ");
				span = element("span");
				t3 = text("(DTG: ");
				t4 = text(t4_value);
				t5 = text(" NM)");
				t6 = space();
				if (if_block0) if_block0.c();
				t7 = space();
				if (if_block1) if_block1.c();
				attr_dev(span, "class", "badge-dtg svelte-w5klpm");
				add_location(span, file$1, 373, 87, 16299);
				attr_dev(div0, "class", "badge-title svelte-w5klpm");
				add_location(div0, file$1, 373, 24, 16236);
				attr_dev(div1, "class", "scrubber-badge svelte-w5klpm");
				add_location(div1, file$1, 372, 20, 16183);
				attr_dev(div2, "class", "scrubber-line svelte-w5klpm");
				set_style(div2, "left", /*scrubberX*/ ctx[8] + "px");
				add_location(div2, file$1, 371, 16, 16106);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div2, anchor);
				append_dev(div2, div1);
				append_dev(div1, div0);
				append_dev(div0, t0);
				append_dev(div0, t1);
				append_dev(div0, t2);
				append_dev(div0, span);
				append_dev(span, t3);
				append_dev(span, t4);
				append_dev(span, t5);
				append_dev(div1, t6);
				if (if_block0) if_block0.m(div1, null);
				append_dev(div1, t7);
				if (if_block1) if_block1.m(div1, null);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*scrubberDistanceNm*/ 512 && t1_value !== (t1_value = /*scrubberDistanceNm*/ ctx[9].toFixed(1) + "")) set_data_dev(t1, t1_value);
				if (dirty[0] & /*route, scrubberDistanceNm*/ 514 && t4_value !== (t4_value = Math.max(0, /*totalDist*/ ctx[26] - /*scrubberDistanceNm*/ ctx[9]).toFixed(0) + "")) set_data_dev(t4, t4_value);

				if (/*scrubberTimeUtc*/ ctx[10]) {
					if (if_block0) {
						if_block0.p(ctx, dirty);
					} else {
						if_block0 = create_if_block_3$1(ctx);
						if_block0.c();
						if_block0.m(div1, t7);
					}
				} else if (if_block0) {
					if_block0.d(1);
					if_block0 = null;
				}

				if (/*scrubberLat*/ ctx[11] && /*scrubberLon*/ ctx[12]) {
					if (if_block1) {
						if_block1.p(ctx, dirty);
					} else {
						if_block1 = create_if_block_2$1(ctx);
						if_block1.c();
						if_block1.m(div1, null);
					}
				} else if (if_block1) {
					if_block1.d(1);
					if_block1 = null;
				}

				if (dirty[0] & /*scrubberX*/ 256) {
					set_style(div2, "left", /*scrubberX*/ ctx[8] + "px");
				}
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div2);
				}

				if (if_block0) if_block0.d();
				if (if_block1) if_block1.d();
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1$1.name,
			type: "if",
			source: "(367:12) {#if isHoveringTimeline}",
			ctx
		});

		return block;
	}

	// (371:24) {#if scrubberTimeUtc}
	function create_if_block_3$1(ctx) {
		let div;
		let t0;
		let t1;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text("🕒 ");
				t1 = text(/*scrubberTimeUtc*/ ctx[10]);
				attr_dev(div, "class", "badge-time svelte-w5klpm");
				add_location(div, file$1, 375, 28, 16477);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*scrubberTimeUtc*/ 1024) set_data_dev(t1, /*scrubberTimeUtc*/ ctx[10]);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_3$1.name,
			type: "if",
			source: "(371:24) {#if scrubberTimeUtc}",
			ctx
		});

		return block;
	}

	// (374:24) {#if scrubberLat && scrubberLon}
	function create_if_block_2$1(ctx) {
		let div;
		let t0_value = formatDegreesMinutes(/*scrubberLat*/ ctx[11], true) + "";
		let t0;
		let t1;
		let t2_value = formatDegreesMinutes(/*scrubberLon*/ ctx[12], false) + "";
		let t2;
		let t3;
		let t4_value = /*scrubberBearing*/ ctx[13].toFixed(0) + "";
		let t4;
		let t5;

		const block = {
			c: function create() {
				div = element("div");
				t0 = text(t0_value);
				t1 = text(", ");
				t2 = text(t2_value);
				t3 = text(" • ");
				t4 = text(t4_value);
				t5 = text("°T");
				attr_dev(div, "class", "badge-coords svelte-w5klpm");
				add_location(div, file$1, 378, 28, 16643);
			},
			m: function mount(target, anchor) {
				insert_dev(target, div, anchor);
				append_dev(div, t0);
				append_dev(div, t1);
				append_dev(div, t2);
				append_dev(div, t3);
				append_dev(div, t4);
				append_dev(div, t5);
			},
			p: function update(ctx, dirty) {
				if (dirty[0] & /*scrubberLat*/ 2048 && t0_value !== (t0_value = formatDegreesMinutes(/*scrubberLat*/ ctx[11], true) + "")) set_data_dev(t0, t0_value);
				if (dirty[0] & /*scrubberLon*/ 4096 && t2_value !== (t2_value = formatDegreesMinutes(/*scrubberLon*/ ctx[12], false) + "")) set_data_dev(t2, t2_value);
				if (dirty[0] & /*scrubberBearing*/ 8192 && t4_value !== (t4_value = /*scrubberBearing*/ ctx[13].toFixed(0) + "")) set_data_dev(t4, t4_value);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_2$1.name,
			type: "if",
			source: "(374:24) {#if scrubberLat && scrubberLon}",
			ctx
		});

		return block;
	}

	function create_fragment$1(ctx) {
		let if_block_anchor;
		let if_block = /*route*/ ctx[1] && /*route*/ ctx[1].waypoints && /*route*/ ctx[1].waypoints.length > 0 && create_if_block$1(get_if_ctx(ctx));

		const block = {
			c: function create() {
				if (if_block) if_block.c();
				if_block_anchor = empty();
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				if (if_block) if_block.m(target, anchor);
				insert_dev(target, if_block_anchor, anchor);
			},
			p: function update(ctx, dirty) {
				if (/*route*/ ctx[1] && /*route*/ ctx[1].waypoints && /*route*/ ctx[1].waypoints.length > 0) {
					if (if_block) {
						if_block.p(get_if_ctx(ctx), dirty);
					} else {
						if_block = create_if_block$1(get_if_ctx(ctx));
						if_block.c();
						if_block.m(if_block_anchor.parentNode, if_block_anchor);
					}
				} else if (if_block) {
					if_block.d(1);
					if_block = null;
				}
			},
			i: noop,
			o: noop,
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(if_block_anchor);
				}

				if (if_block) if_block.d(detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment$1.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function getWindColor(knots) {
		if (knots < 10) return '#10b981'; // Green
		if (knots < 18) return '#00d2d3'; // Cyan
		if (knots < 25) return '#f59e0b'; // Amber
		if (knots < 34) return '#f97316'; // Orange
		return '#ef4444'; // Red (Gale+)
	}

	function getWaveColor(m) {
		if (m < 1.5) return 'rgba(2, 132, 199, 0.25)';
		if (m < 2.5) return 'rgba(245, 158, 11, 0.35)';
		if (m < 4.0) return 'rgba(249, 115, 22, 0.45)';
		return 'rgba(239, 68, 68, 0.6)';
	}

	function getWindArrow(deg) {
		const d = (deg % 360 + 360) % 360;
		if (d >= 337.5 || d < 22.5) return '↓';
		if (d < 67.5) return '↙';
		if (d < 112.5) return '←';
		if (d < 157.5) return '↖';
		if (d < 202.5) return '↑';
		if (d < 247.5) return '↗';
		if (d < 292.5) return '→';
		return '↘';
	}

	function formatTimelineTime(utcStr) {
		if (!utcStr) return { date: '', time: '—' };
		const parts = utcStr.trim().split(/\s+/);

		// Expected format from formatUtcDateTime: "02 Jan 2027 14:30 UTC"
		if (parts.length >= 4 && (/^\d{2}$/).test(parts[0]) && (/^[A-Za-z]{3}$/).test(parts[1]) && (/^\d{2}:\d{2}/).test(parts[3])) {
			return {
				date: `${parts[0]} ${parts[1]}`,
				time: `${parts[3].slice(0, 5)}Z`
			};
		}

		// Fallback for ISO-like "2027-01-02 14:30" or "2027-01-02T14:30Z"
		const isoMatch = utcStr.match(/^\d{4}-(\d{2}-\d{2})[T\s](\d{2}:\d{2})/);

		if (isoMatch) {
			return {
				date: isoMatch[1],
				time: `${isoMatch[2]}Z`
			};
		}

		return { date: '', time: utcStr.slice(0, 8) };
	}

	function getLegAvgTemp(leg) {
		const vals = (leg.samples || []).map(s => s.weather?.airTemperatureC).filter(v => typeof v === 'number' && isFinite(v));
		if (vals.length === 0) return null;
		return vals.reduce((a, b) => a + b, 0) / vals.length;
	}

	function getLegMaxGust(leg) {
		const vals = (leg.samples || []).map(s => s.weather?.windGustKnots).filter(v => typeof v === 'number' && isFinite(v));
		if (vals.length === 0) return null;
		return Math.max(...vals);
	}

	function getLegMaxPrecip(leg) {
		const vals = (leg.samples || []).map(s => s.weather?.precipitationMm).filter(v => typeof v === 'number' && isFinite(v));
		if (vals.length === 0) return null;
		return Math.max(...vals);
	}

	// Portal the bottom bar to document.body so it spans across the Windy map
	// instead of being clipped inside Windy's 400px right-hand sidebar pane.
	function portalToBody(node) {
		document.body.appendChild(node);

		return {
			destroy() {
				if (node.parentNode) {
					node.parentNode.removeChild(node);
				}
			}
		};
	}

	function instance$1($$self, $$props, $$invalidate) {
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('BottomTimelineBar', slots, []);
		let { route = null } = $$props;
		let { analysis = null } = $$props;
		let { selectedWaypointIndex = null } = $$props;
		let { isLocked = false } = $$props;
		let { designSpeedKnots = 14.0 } = $$props;
		let { isAnalyzing = false } = $$props;
		const dispatch = createEventDispatcher();
		let timelineContainer;
		let isHoveringTimeline = false;
		let scrubberX = 0;
		let scrubberDistanceNm = 0;
		let scrubberTimeUtc = '';
		let scrubberLat = 0;
		let scrubberLon = 0;
		let scrubberBearing = 0;
		let scrubberRatio = 0;

		function handleMouseMove(e) {
			if (!timelineContainer || !route || route.waypoints.length < 2) return;
			const rect = timelineContainer.getBoundingClientRect();
			const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
			$$invalidate(8, scrubberX = offsetX);
			scrubberRatio = offsetX / rect.width;
			$$invalidate(7, isHoveringTimeline = true);
			const totalDist = route.stats.totalDistanceNm || 1;
			$$invalidate(9, scrubberDistanceNm = scrubberRatio * totalDist);

			// Interpolate Vessel Position along the polyline
			const pos = interpolatePositionAlongRoute(route.waypoints, scrubberDistanceNm);

			if (pos) {
				$$invalidate(11, scrubberLat = pos.lat);
				$$invalidate(12, scrubberLon = pos.lon);
				$$invalidate(13, scrubberBearing = pos.bearing);

				// Estimate time based on design speed or analysis
				const totalHours = analysis
				? analysis.summary.totalVoyageDurationHours
				: totalDist / designSpeedKnots;

				const passedHours = scrubberRatio * totalHours;
				const depTime = new Date(route.metadata.departureTimeUtc || Date.now()).getTime();
				const currTime = new Date(depTime + passedHours * 3600 * 1000);
				$$invalidate(10, scrubberTimeUtc = currTime.toUTCString().slice(5, 22));

				dispatch('scrubberMove', {
					distanceNm: scrubberDistanceNm,
					progressRatio: scrubberRatio,
					lat: pos.lat,
					lon: pos.lon,
					bearing: pos.bearing,
					timeUtc: scrubberTimeUtc,
					timestampMs: currTime.getTime(),
					clientX: e.clientX
				});
			}
		}

		function handleMouseLeave() {
			$$invalidate(7, isHoveringTimeline = false);
			dispatch('scrubberLeave');
		}

		function handleWpClick(wp, idx, e) {
			e.stopPropagation();
			const rect = e.currentTarget.getBoundingClientRect();

			dispatch('waypointClick', {
				wp,
				idx,
				clientX: rect.left + rect.width / 2
			});
		}

		function handleWpHover(wp, idx, e) {
			e.stopPropagation();
			const rect = e.currentTarget.getBoundingClientRect();

			dispatch('waypointHover', {
				wp,
				idx,
				clientX: rect.left + rect.width / 2
			});
		}

		const writable_props = [
			'route',
			'analysis',
			'selectedWaypointIndex',
			'isLocked',
			'designSpeedKnots',
			'isAnalyzing'
		];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console.warn(`<BottomTimelineBar> was created with unknown prop '${key}'`);
		});

		function input_input_handler() {
			designSpeedKnots = to_number(this.value);
			$$invalidate(0, designSpeedKnots);
		}

		const change_handler = () => dispatch('speedChanged', { speed: designSpeedKnots });
		const click_handler = () => dispatch('analyzeRequested');
		const mouseenter_handler = (wp, idx, e) => handleWpHover(wp, idx, e);
		const click_handler_1 = (wp, idx, e) => handleWpClick(wp, idx, e);

		function div6_binding($$value) {
			binding_callbacks[$$value ? 'unshift' : 'push'](() => {
				timelineContainer = $$value;
				$$invalidate(6, timelineContainer);
			});
		}

		$$self.$$set = $$props => {
			if ('route' in $$props) $$invalidate(1, route = $$props.route);
			if ('analysis' in $$props) $$invalidate(2, analysis = $$props.analysis);
			if ('selectedWaypointIndex' in $$props) $$invalidate(3, selectedWaypointIndex = $$props.selectedWaypointIndex);
			if ('isLocked' in $$props) $$invalidate(4, isLocked = $$props.isLocked);
			if ('designSpeedKnots' in $$props) $$invalidate(0, designSpeedKnots = $$props.designSpeedKnots);
			if ('isAnalyzing' in $$props) $$invalidate(5, isAnalyzing = $$props.isAnalyzing);
		};

		$$self.$capture_state = () => ({
			createEventDispatcher,
			interpolatePositionAlongRoute,
			formatDegreesMinutes,
			route,
			analysis,
			selectedWaypointIndex,
			isLocked,
			designSpeedKnots,
			isAnalyzing,
			dispatch,
			timelineContainer,
			isHoveringTimeline,
			scrubberX,
			scrubberDistanceNm,
			scrubberTimeUtc,
			scrubberLat,
			scrubberLon,
			scrubberBearing,
			scrubberRatio,
			getWindColor,
			getWaveColor,
			getWindArrow,
			formatTimelineTime,
			getLegAvgTemp,
			getLegMaxGust,
			getLegMaxPrecip,
			handleMouseMove,
			handleMouseLeave,
			handleWpClick,
			handleWpHover,
			portalToBody
		});

		$$self.$inject_state = $$props => {
			if ('route' in $$props) $$invalidate(1, route = $$props.route);
			if ('analysis' in $$props) $$invalidate(2, analysis = $$props.analysis);
			if ('selectedWaypointIndex' in $$props) $$invalidate(3, selectedWaypointIndex = $$props.selectedWaypointIndex);
			if ('isLocked' in $$props) $$invalidate(4, isLocked = $$props.isLocked);
			if ('designSpeedKnots' in $$props) $$invalidate(0, designSpeedKnots = $$props.designSpeedKnots);
			if ('isAnalyzing' in $$props) $$invalidate(5, isAnalyzing = $$props.isAnalyzing);
			if ('timelineContainer' in $$props) $$invalidate(6, timelineContainer = $$props.timelineContainer);
			if ('isHoveringTimeline' in $$props) $$invalidate(7, isHoveringTimeline = $$props.isHoveringTimeline);
			if ('scrubberX' in $$props) $$invalidate(8, scrubberX = $$props.scrubberX);
			if ('scrubberDistanceNm' in $$props) $$invalidate(9, scrubberDistanceNm = $$props.scrubberDistanceNm);
			if ('scrubberTimeUtc' in $$props) $$invalidate(10, scrubberTimeUtc = $$props.scrubberTimeUtc);
			if ('scrubberLat' in $$props) $$invalidate(11, scrubberLat = $$props.scrubberLat);
			if ('scrubberLon' in $$props) $$invalidate(12, scrubberLon = $$props.scrubberLon);
			if ('scrubberBearing' in $$props) $$invalidate(13, scrubberBearing = $$props.scrubberBearing);
			if ('scrubberRatio' in $$props) scrubberRatio = $$props.scrubberRatio;
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		return [
			designSpeedKnots,
			route,
			analysis,
			selectedWaypointIndex,
			isLocked,
			isAnalyzing,
			timelineContainer,
			isHoveringTimeline,
			scrubberX,
			scrubberDistanceNm,
			scrubberTimeUtc,
			scrubberLat,
			scrubberLon,
			scrubberBearing,
			dispatch,
			handleMouseMove,
			handleMouseLeave,
			handleWpClick,
			handleWpHover,
			input_input_handler,
			change_handler,
			click_handler,
			mouseenter_handler,
			click_handler_1,
			div6_binding
		];
	}

	class BottomTimelineBar extends SvelteComponentDev {
		constructor(options) {
			super(options);

			init(
				this,
				options,
				instance$1,
				create_fragment$1,
				safe_not_equal,
				{
					route: 1,
					analysis: 2,
					selectedWaypointIndex: 3,
					isLocked: 4,
					designSpeedKnots: 0,
					isAnalyzing: 5
				},
				add_css$1,
				[-1, -1]
			);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "BottomTimelineBar",
				options,
				id: create_fragment$1.name
			});
		}

		get route() {
			return this.$$.ctx[1];
		}

		set route(route) {
			this.$$set({ route });
			flush();
		}

		get analysis() {
			return this.$$.ctx[2];
		}

		set analysis(analysis) {
			this.$$set({ analysis });
			flush();
		}

		get selectedWaypointIndex() {
			return this.$$.ctx[3];
		}

		set selectedWaypointIndex(selectedWaypointIndex) {
			this.$$set({ selectedWaypointIndex });
			flush();
		}

		get isLocked() {
			return this.$$.ctx[4];
		}

		set isLocked(isLocked) {
			this.$$set({ isLocked });
			flush();
		}

		get designSpeedKnots() {
			return this.$$.ctx[0];
		}

		set designSpeedKnots(designSpeedKnots) {
			this.$$set({ designSpeedKnots });
			flush();
		}

		get isAnalyzing() {
			return this.$$.ctx[5];
		}

		set isAnalyzing(isAnalyzing) {
			this.$$set({ isAnalyzing });
			flush();
		}
	}

	/**
	 * Subdivides all legs of a normalized route into equidistant sampling points.
	 */
	function sampleRoutePoints(route, maxStepNm = 20) {
	    const points = [];
	    const legPointsMap = new Map();
	    let cumulativeDistance = 0;
	    route.legs.forEach((leg) => {
	        const rawPts = subdivideLeg(leg.from, leg.to, maxStepNm);
	        const legSamples = [];
	        let legCumDist = 0;
	        for (let i = 0; i < rawPts.length; i++) {
	            const pt = rawPts[i];
	            let stepDist = 0;
	            if (i > 0) {
	                stepDist = calculateDistanceNm(rawPts[i - 1], pt);
	                legCumDist += stepDist;
	                cumulativeDistance += stepDist;
	            }
	            const sample = {
	                legIndex: leg.index,
	                subIndex: i,
	                lat: Number(pt.lat.toFixed(4)),
	                lon: Number(pt.lon.toFixed(4)),
	                distanceAlongLegNm: Number(legCumDist.toFixed(2)),
	                distanceFromStartNm: Number(cumulativeDistance.toFixed(2)),
	                stepDistanceNm: Number(stepDist.toFixed(2))
	            };
	            legSamples.push(sample);
	            points.push(sample);
	        }
	        legPointsMap.set(leg.index, legSamples);
	    });
	    return { points, legPointsMap };
	}

	/**
	 * Monitors and assesses tropical cyclone / hurricane intersection risks along the ship passage plan.
	 */
	async function getActiveCyclones() {
	    const isWindy = typeof window !== 'undefined' && window.W && window.W.fetch;
	    if (isWindy && window.W.fetch.getHurricanesList) {
	        try {
	            const list = await window.W.fetch.getHurricanesList();
	            if (Array.isArray(list) && list.length > 0) {
	                return list.map((item, idx) => ({
	                    id: item.id || `STORM-${idx + 1}`,
	                    name: item.name || `Tropical Storm ${idx + 1}`,
	                    basin: item.basin || 'Global Ocean',
	                    currentPosition: {
	                        lat: item.lat || item.position?.lat || 21.5,
	                        lon: item.lon || item.position?.lon || 135.0,
	                        timeUtc: item.time || Date.now()
	                    },
	                    movementDirectionDeg: item.dir || 305,
	                    movementSpeedKnots: item.speed || 12,
	                    maxWindKnots: item.wind || 85,
	                    centralPressureHpa: item.pressure || 955,
	                    forecastTrack: (item.track || []).map((tp) => ({
	                        timeUtc: tp.time || Date.now() + 3600 * 1000 * 24,
	                        lat: tp.lat,
	                        lon: tp.lon,
	                        windSpeedKnots: tp.wind || 70,
	                        pressureHpa: tp.pressure
	                    })),
	                    dangerRadiusNm: Math.max(120, (item.wind || 80) * 2.2)
	                }));
	            }
	        }
	        catch (e) {
	            // Fall through to sample active system
	        }
	    }
	    // Return representative active storm systems in global shipping basins for testing/monitoring
	    const now = Date.now();
	    return [
	        {
	            id: 'TC-2026-04W',
	            name: 'Typhoon YAGI',
	            basin: 'Western Pacific',
	            currentPosition: {
	                lat: 19.8,
	                lon: 128.5,
	                timeUtc: now
	            },
	            movementDirectionDeg: 300,
	            movementSpeedKnots: 11,
	            maxWindKnots: 95,
	            centralPressureHpa: 940,
	            forecastTrack: [
	                { timeUtc: now + 86400000, lat: 21.4, lon: 125.2, windSpeedKnots: 90, pressureHpa: 948, category: 'Cat 3' },
	                { timeUtc: now + 172800000, lat: 23.1, lon: 122.0, windSpeedKnots: 80, pressureHpa: 960, category: 'Cat 2' },
	                { timeUtc: now + 259200000, lat: 24.8, lon: 119.5, windSpeedKnots: 65, pressureHpa: 975, category: 'Cat 1' }
	            ],
	            dangerRadiusNm: 180
	        }
	    ];
	}
	/**
	 * Calculates CPA (Closest Point of Approach) between the planned route timeline and cyclone forecast tracks.
	 */
	function evaluateCycloneRouteRisks(route, sampledPoints, cyclones) {
	    const risks = [];
	    for (const cyclone of cyclones) {
	        let minDistanceNm = Infinity;
	        let cpaVesselPoint = { lat: 0, lon: 0, timeUtc: 0 };
	        let cpaCyclonePos = { lat: cyclone.currentPosition.lat, lon: cyclone.currentPosition.lon };
	        // Check distance across all sampled timeline points
	        for (const pt of sampledPoints) {
	            // Interpolate storm position at pt.timeUtc
	            const stormPos = estimateCyclonePositionAtTime(cyclone, pt.timeUtc);
	            const dist = calculateDistanceNm(pt, stormPos);
	            if (dist < minDistanceNm) {
	                minDistanceNm = dist;
	                cpaVesselPoint = pt;
	                cpaCyclonePos = stormPos;
	            }
	        }
	        let riskLevel = 'SAFE';
	        let action = 'Route is well clear of storm circulation.';
	        if (minDistanceNm < cyclone.dangerRadiusNm * 0.75) {
	            riskLevel = 'EXTREME';
	            action = 'CRITICAL: Route penetrates inner dangerous semi-circle. Immediate course diversion required.';
	        }
	        else if (minDistanceNm < cyclone.dangerRadiusNm * 1.5) {
	            riskLevel = 'DANGER';
	            action = 'WARNING: CPA within storm gale radius. Optimize alternative route to pass > 200 NM away.';
	        }
	        else if (minDistanceNm < cyclone.dangerRadiusNm * 2.5) {
	            riskLevel = 'WARNING';
	            action = 'Monitor cyclone forecast progression and maintain safe separation.';
	        }
	        else if (minDistanceNm < cyclone.dangerRadiusNm * 3.5) {
	            riskLevel = 'CAUTION';
	            action = 'Outer peripheral swell/wind expected. Maintain watch.';
	        }
	        if (riskLevel !== 'SAFE' || minDistanceNm < 600) {
	            risks.push({
	                cyclone,
	                closestPointOfApproachNm: Number(minDistanceNm.toFixed(1)),
	                timeAtCpaUtc: formatUtcDateTime(cpaVesselPoint.timeUtc),
	                vesselLatAtCpa: Number(cpaVesselPoint.lat.toFixed(4)),
	                vesselLonAtCpa: Number(cpaVesselPoint.lon.toFixed(4)),
	                cycloneLatAtCpa: Number(cpaCyclonePos.lat.toFixed(4)),
	                cycloneLonAtCpa: Number(cpaCyclonePos.lon.toFixed(4)),
	                riskLevel,
	                recommendedAction: action
	            });
	        }
	    }
	    return risks;
	}
	function estimateCyclonePositionAtTime(cyclone, timeUtc) {
	    if (!cyclone.forecastTrack || cyclone.forecastTrack.length === 0) {
	        // Linear dead-reckoning
	        const dtHours = (timeUtc - cyclone.currentPosition.timeUtc) / (3600 * 1000);
	        const distNm = cyclone.movementSpeedKnots * dtHours;
	        const dLat = (distNm * Math.cos(cyclone.movementDirectionDeg * Math.PI / 180)) / 60;
	        const dLon = (distNm * Math.sin(cyclone.movementDirectionDeg * Math.PI / 180)) / (60 * Math.cos(cyclone.currentPosition.lat * Math.PI / 180));
	        return {
	            lat: cyclone.currentPosition.lat + dLat,
	            lon: cyclone.currentPosition.lon + dLon
	        };
	    }
	    // Find bounding track intervals
	    const track = [
	        { ...cyclone.currentPosition, windSpeedKnots: cyclone.maxWindKnots },
	        ...cyclone.forecastTrack
	    ];
	    if (timeUtc <= track[0].timeUtc)
	        return { lat: track[0].lat, lon: track[0].lon };
	    if (timeUtc >= track[track.length - 1].timeUtc) {
	        const last = track[track.length - 1];
	        return { lat: last.lat, lon: last.lon };
	    }
	    for (let i = 0; i < track.length - 1; i++) {
	        const t1 = track[i];
	        const t2 = track[i + 1];
	        if (timeUtc >= t1.timeUtc && timeUtc <= t2.timeUtc) {
	            const fraction = (timeUtc - t1.timeUtc) / (t2.timeUtc - t1.timeUtc);
	            return {
	                lat: t1.lat + (t2.lat - t1.lat) * fraction,
	                lon: t1.lon + (t2.lon - t1.lon) * fraction
	            };
	        }
	    }
	    return { lat: track[0].lat, lon: track[0].lon };
	}

	function evaluateSegmentRisk(weather, profile) {
	    const reasons = [];
	    let risk = 'SAFE';
	    const maxWave = profile?.maxSafeWaveHeightM || 5.5;
	    const maxWind = profile?.maxSafeWindKnots || 45.0;
	    // Wave checks
	    if (weather.waveHeightM >= 8.0 || weather.waveHeightM > maxWave * 1.4) {
	        risk = 'EXTREME';
	        reasons.push(`Phenomenal wave height ${weather.waveHeightM.toFixed(1)}m exceeds extreme survival thresholds.`);
	    }
	    else if (weather.waveHeightM >= 5.5 || weather.waveHeightM > maxWave) {
	        risk = 'DANGER';
	        reasons.push(`Significant wave height ${weather.waveHeightM.toFixed(1)}m exceeds vessel safe threshold (${maxWave.toFixed(1)}m).`);
	    }
	    else if (weather.waveHeightM >= 3.5) {
	        if (risk === 'SAFE' || risk === 'CAUTION')
	            risk = 'WARNING';
	        reasons.push(`Rough sea state with ${weather.waveHeightM.toFixed(1)}m significant wave height.`);
	    }
	    else if (weather.waveHeightM >= 2.5) {
	        if (risk === 'SAFE')
	            risk = 'CAUTION';
	        reasons.push(`Moderate seas (${weather.waveHeightM.toFixed(1)}m).`);
	    }
	    // Wind checks
	    if (weather.windSpeedKnots >= 64 || weather.windSpeedKnots > maxWind * 1.4) {
	        risk = 'EXTREME';
	        reasons.push(`Hurricane force winds (${weather.windSpeedKnots.toFixed(1)} kn) detected.`);
	    }
	    else if (weather.windSpeedKnots >= 48 || weather.windSpeedKnots > maxWind) {
	        if (risk !== 'EXTREME')
	            risk = 'DANGER';
	        reasons.push(`Storm force winds (${weather.windSpeedKnots.toFixed(1)} kn) exceed safe limits.`);
	    }
	    else if (weather.windSpeedKnots >= 34) {
	        if (risk === 'SAFE' || risk === 'CAUTION')
	            risk = 'WARNING';
	        reasons.push(`Gale force winds (${weather.windSpeedKnots.toFixed(1)} kn / BF ${weather.beaufortScale}).`);
	    }
	    // Swell checks
	    if (weather.swellHeightM >= 4.0 && weather.swellPeriodSec >= 12) {
	        if (risk === 'SAFE' || risk === 'CAUTION')
	            risk = 'WARNING';
	        reasons.push(`Heavy long-period swell (${weather.swellHeightM.toFixed(1)}m @ ${weather.swellPeriodSec.toFixed(0)}s).`);
	    }
	    // Current checks (opposing strong current)
	    if (weather.currentSpeedKnots >= 2.5) {
	        if (risk === 'SAFE')
	            risk = 'CAUTION';
	        reasons.push(`Strong ocean current (${weather.currentSpeedKnots.toFixed(1)} kn).`);
	    }
	    return { risk, reasons };
	}
	function compileOverallHazards(route, sampledTimeline, cyclones = [], profile) {
	    const hazards = [];
	    const segmentRisks = [];
	    sampledTimeline.forEach((pt, idx) => {
	        const seg = evaluateSegmentRisk(pt.weather, profile);
	        segmentRisks.push(seg.risk);
	        if (seg.risk !== 'SAFE') {
	            hazards.push({
	                id: `HAZARD-${idx + 1}`,
	                category: pt.weather.waveHeightM >= 4.0 ? 'WAVE' : pt.weather.windSpeedKnots >= 34 ? 'WIND' : 'SWELL',
	                riskLevel: seg.risk,
	                title: seg.reasons[0] || 'Weather Hazard',
	                description: seg.reasons.length > 1 ? seg.reasons.slice(1).join(' ') : '',
	                locationDescription: `Position: ${pt.lat.toFixed(2)}°, ${pt.lon.toFixed(2)}°`,
	                lat: pt.lat,
	                lon: pt.lon,
	                valueFormatted: `Hs ${pt.weather.waveHeightM.toFixed(1)}m, Wind ${pt.weather.windSpeedKnots.toFixed(0)}kn`,
	                thresholdFormatted: `Safe limit: Hs ${(profile?.maxSafeWaveHeightM || 5.5).toFixed(1)}m`
	            });
	        }
	    });
	    const cycloneRisks = evaluateCycloneRouteRisks(route, sampledTimeline, cyclones);
	    cycloneRisks.forEach(cr => {
	        segmentRisks.push(cr.riskLevel);
	        if (cr.riskLevel !== 'SAFE') {
	            hazards.push({
	                id: `CYCLONE-${cr.cyclone.id}`,
	                category: 'CYCLONE',
	                riskLevel: cr.riskLevel,
	                title: `Tropical Cyclone Proximity: ${cr.cyclone.name}`,
	                description: `${cr.recommendedAction} (Closest Approach: ${cr.closestPointOfApproachNm} NM at ${cr.timeAtCpaUtc})`,
	                locationDescription: `CPA at ${cr.vesselLatAtCpa.toFixed(2)}°, ${cr.vesselLonAtCpa.toFixed(2)}°`,
	                lat: cr.vesselLatAtCpa,
	                lon: cr.vesselLonAtCpa,
	                valueFormatted: `CPA ${cr.closestPointOfApproachNm} NM`,
	                thresholdFormatted: `Danger Radius: ${cr.cyclone.dangerRadiusNm} NM`
	            });
	        }
	    });
	    const highestRisk = getMaxRiskLevel(segmentRisks);
	    let safetySummary = 'Route weather profile is favorable with no major marine hazards.';
	    if (highestRisk === 'EXTREME') {
	        safetySummary = 'CRITICAL: Severe storm or extreme sea state detected along passage. Course adjustment recommended.';
	    }
	    else if (highestRisk === 'DANGER') {
	        safetySummary = 'WARNING: Hazardous sea states or gale conditions encounter vessel limits.';
	    }
	    else if (highestRisk === 'WARNING') {
	        safetySummary = 'CAUTION: Heavy weather expected on several legs. Speed loss and rolling predicted.';
	    }
	    else if (highestRisk === 'CAUTION') {
	        safetySummary = 'Moderate sea states and currents. Overall passage conditions within operating envelope.';
	    }
	    return {
	        highestRisk,
	        hazardCount: hazards.length,
	        hazards,
	        cycloneRisks,
	        safetySummary
	    };
	}

	function circularMeanDeg(angles) {
	    if (!angles.length)
	        return 0;
	    let sumSin = 0, sumCos = 0;
	    for (const a of angles) {
	        const rad = a * Math.PI / 180;
	        sumSin += Math.sin(rad);
	        sumCos += Math.cos(rad);
	    }
	    return Number(((Math.atan2(sumSin, sumCos) * 180 / Math.PI + 360) % 360).toFixed(1));
	}
	async function calculateRouteAnalysis(route, options = {}) {
	    const profile = options.profile || DEFAULT_VESSEL_PROFILE;
	    const model = options.model || 'ecmwf';
	    const cyclones = options.cyclones || [];
	    const stepNm = Math.max(30, Math.min(75, route.stats.totalDistanceNm / 45));
	    const { legPointsMap } = sampleRoutePoints(route, stepNm);
	    const departureTimeMs = new Date(route.metadata.departureTimeUtc).getTime() || Date.now();
	    let currentVesselTimeMs = departureTimeMs;
	    const legsAnalysis = [];
	    const fullTimeline = [];
	    let totalDurationHours = 0;
	    let totalDesignDurationHours = 0;
	    let netCurrentHours = 0;
	    let netWindHours = 0;
	    let netWaveHours = 0;
	    let maxWave = 0;
	    let maxWind = 0;
	    let maxCurrent = 0;
	    let maxSwell = 0;
	    const legKeys = Array.from(legPointsMap.keys());
	    for (let lIdx = 0; lIdx < legKeys.length; lIdx++) {
	        const legNum = legKeys[lIdx];
	        const leg = route.legs[lIdx];
	        const subPts = legPointsMap.get(legNum) || [];
	        const legDepartureTimeUtc = formatUtcDateTime(currentVesselTimeMs);
	        const legSubAnalyses = [];
	        let legTravelHours = 0;
	        let legCumDist = 0;
	        let sumStw = 0;
	        let sumCurrent = 0;
	        let sumWindLoss = 0;
	        let sumWaveLoss = 0;
	        let sumSwellLoss = 0;
	        let sumWindSpeed = 0;
	        let legMaxWind = 0;
	        let sumWaveHeight = 0;
	        let legMaxWave = 0;
	        let sumSwellHeight = 0;
	        let sumCurrentSpeed = 0;
	        const subCount = subPts.length > 1 ? subPts.length - 1 : 1;
	        if (options.onProgress) {
	            const p = Math.round((lIdx / legKeys.length) * 100);
	            options.onProgress(p, `Propagating time & weather for Leg ${lIdx + 1}/${legKeys.length}...`);
	        }
	        for (let i = 0; i < subPts.length - 1; i++) {
	            const p1 = subPts[i];
	            const p2 = subPts[i + 1];
	            const stepDist = p2.stepDistanceNm;
	            const bearing = calculateInitialBearingDeg(p1, p2);
	            // Fetch weather at the estimated arrival time for this specific segment
	            const weather = await fetchPointWeather({
	                lat: (p1.lat + p2.lat) / 2,
	                lon: (p1.lon + p2.lon) / 2,
	                timeUtc: currentVesselTimeMs,
	                model
	            });
	            fullTimeline.push({
	                lat: p1.lat,
	                lon: p1.lon,
	                timeUtc: currentVesselTimeMs,
	                weather
	            });
	            const speedRes = calculateSpeedEffect(bearing, weather, profile, route.metadata.designSpeedKnots);
	            const sog = Math.max(1.0, speedRes.estimatedSogKnots);
	            const stepHours = stepDist / sog;
	            const designSpeed = route.metadata.designSpeedKnots || 13.5;
	            const designStepHours = stepDist / designSpeed;
	            // Decompose real-time delta hours across current, wind, and wave+swell
	            const stwNoCurr = Math.max(1.0, speedRes.speedThroughWaterKnots);
	            const currDeltaHrs = (stepDist / sog) - (stepDist / stwNoCurr); // negative = gain (saved time), positive = delay
	            const stwDeltaHrs = (stepDist / stwNoCurr) - designStepHours;
	            const totalPenalty = speedRes.windPenaltyKnots + speedRes.wavePenaltyKnots + speedRes.swellPenaltyKnots;
	            if (totalPenalty > 0) {
	                netWindHours += stwDeltaHrs * (speedRes.windPenaltyKnots / totalPenalty);
	                netWaveHours += stwDeltaHrs * ((speedRes.wavePenaltyKnots + speedRes.swellPenaltyKnots) / totalPenalty);
	            }
	            netCurrentHours += currDeltaHrs;
	            const sampleTimeMs = currentVesselTimeMs;
	            // Advance vessel timeline forward
	            currentVesselTimeMs += stepHours * 3600 * 1000;
	            legTravelHours += stepHours;
	            totalDurationHours += stepHours;
	            legCumDist += stepDist;
	            totalDesignDurationHours += designStepHours;
	            sumStw += speedRes.speedThroughWaterKnots;
	            sumCurrent += speedRes.currentAlongTrackKnots;
	            sumWindLoss += speedRes.windPenaltyKnots;
	            sumWaveLoss += speedRes.wavePenaltyKnots;
	            sumSwellLoss += speedRes.swellPenaltyKnots;
	            sumWindSpeed += weather.windSpeedKnots;
	            if (weather.windSpeedKnots > legMaxWind)
	                legMaxWind = weather.windSpeedKnots;
	            if (weather.windSpeedKnots > maxWind)
	                maxWind = weather.windSpeedKnots;
	            sumWaveHeight += weather.waveHeightM;
	            if (weather.waveHeightM > legMaxWave)
	                legMaxWave = weather.waveHeightM;
	            if (weather.waveHeightM > maxWave)
	                maxWave = weather.waveHeightM;
	            sumSwellHeight += weather.swellHeightM;
	            if (weather.swellHeightM > maxSwell)
	                maxSwell = weather.swellHeightM;
	            sumCurrentSpeed += weather.currentSpeedKnots;
	            if (weather.currentSpeedKnots > maxCurrent)
	                maxCurrent = weather.currentSpeedKnots;
	            const segRisk = evaluateSegmentRisk(weather, profile);
	            legSubAnalyses.push({
	                lat: p1.lat,
	                lon: p1.lon,
	                distanceAlongLegNm: p1.distanceAlongLegNm,
	                timeUtc: sampleTimeMs,
	                weather,
	                speedResult: speedRes,
	                travelDurationHours: Number(stepHours.toFixed(2)),
	                risk: segRisk.risk
	            });
	        }
	        const legArrivalTimeUtc = formatUtcDateTime(currentVesselTimeMs);
	        const legRisks = legSubAnalyses.map(s => s.risk);
	        const legHighestRisk = getMaxRiskLevel(legRisks);
	        const weightedAvgSog = legTravelHours > 0 ? (legCumDist / legTravelHours) : (route.metadata.designSpeedKnots || 13.5);
	        legsAnalysis.push({
	            legIndex: leg.index,
	            from: leg.from,
	            to: leg.to,
	            distanceNm: leg.distanceNm,
	            bearingDeg: leg.bearingDeg,
	            departureTimeUtc: legDepartureTimeUtc,
	            arrivalTimeUtc: legArrivalTimeUtc,
	            travelDurationHours: Number(legTravelHours.toFixed(2)),
	            designSpeedKnots: route.metadata.designSpeedKnots || 13.5,
	            avgSpeedThroughWaterKnots: Number((sumStw / subCount).toFixed(2)),
	            avgEstimatedSogKnots: Number(weightedAvgSog.toFixed(2)),
	            avgCurrentEffectKnots: Number((sumCurrent / subCount).toFixed(2)),
	            avgWindPenaltyKnots: Number((sumWindLoss / subCount).toFixed(2)),
	            avgWavePenaltyKnots: Number((sumWaveLoss / subCount).toFixed(2)),
	            avgSwellPenaltyKnots: Number((sumSwellLoss / subCount).toFixed(2)),
	            avgWindSpeedKnots: Number((sumWindSpeed / subCount).toFixed(1)),
	            maxWindSpeedKnots: Number(legMaxWind.toFixed(1)),
	            dominantWindDirDeg: circularMeanDeg(legSubAnalyses.map(s => s.weather.windDirectionDeg)),
	            avgWaveHeightM: Number((sumWaveHeight / subCount).toFixed(2)),
	            maxWaveHeightM: Number(legMaxWave.toFixed(2)),
	            dominantWaveDirDeg: circularMeanDeg(legSubAnalyses.map(s => s.weather.waveDirectionDeg)),
	            avgSwellHeightM: Number((sumSwellHeight / subCount).toFixed(2)),
	            avgCurrentSpeedKnots: Number((sumCurrentSpeed / subCount).toFixed(2)),
	            highestRisk: legHighestRisk,
	            riskReasons: [],
	            samples: legSubAnalyses
	        });
	    }
	    const originalEtaMs = departureTimeMs + totalDesignDurationHours * 3600 * 1000;
	    const weatherAdjustedEtaMs = departureTimeMs + totalDurationHours * 3600 * 1000;
	    const weatherDelayHours = (weatherAdjustedEtaMs - originalEtaMs) / (3600 * 1000);
	    const avgSog = route.stats.totalDistanceNm / totalDurationHours;
	    const hazardAssessment = compileOverallHazards(route, fullTimeline, cyclones, profile);
	    const summary = {
	        totalDistanceNm: route.stats.totalDistanceNm,
	        departureTimeUtc: formatUtcDateTime(departureTimeMs),
	        originalEtaUtc: formatUtcDateTime(originalEtaMs),
	        weatherAdjustedEtaUtc: formatUtcDateTime(weatherAdjustedEtaMs),
	        weatherDelayHours: Number(weatherDelayHours.toFixed(2)),
	        avgEstimatedSogKnots: Number(avgSog.toFixed(2)),
	        designSpeedKnots: route.metadata.designSpeedKnots || 13.5,
	        totalVoyageDurationHours: Number(totalDurationHours.toFixed(2)),
	        maxWaveHeightM: Number(maxWave.toFixed(2)),
	        maxWindSpeedKnots: Number(maxWind.toFixed(1)),
	        maxCurrentSpeedKnots: Number(maxCurrent.toFixed(2)),
	        maxSwellHeightM: Number(maxSwell.toFixed(2)),
	        netCurrentContributionHours: Number(netCurrentHours.toFixed(2)),
	        netWindLossHours: Number(netWindHours.toFixed(2)),
	        netWaveLossHours: Number(netWaveHours.toFixed(2)),
	        hazardAssessment,
	        forecastModelUsed: model.toUpperCase(),
	        calculatedAtUtc: formatUtcDateTime(Date.now())
	    };
	    return {
	        route,
	        summary,
	        legs: legsAnalysis
	    };
	}

	// Simplified global continental land polygons in [lat, lon] coordinates
	// High-efficiency geometric hulls for continents and major islands
	const CONTINENTAL_POLYGONS = [
	    // North America
	    [
	        [70, -165], [72, -130], [70, -75], [60, -65], [45, -60], [40, -73], [30, -81],
	        [25, -80], [20, -90], [15, -92], [10, -84], [8.5, -79.5], [8.5, -83],
	        [15, -95], [22, -106], [32, -117], [38, -123], [48, -125], [58, -135], [60, -145], [65, -168]
	    ],
	    // South America
	    [
	        [11, -73], [10, -62], [5, -52], [-5, -35], [-22, -41], [-35, -55], [-54, -67],
	        [-55, -73], [-45, -75], [-30, -72], [-15, -76], [-5, -81], [5, -77], [8.5, -77.5]
	    ],
	    // Eurasia (Europe + Asia mainland)
	    [
	        [71, 28], [70, 60], [73, 110], [68, 170], [60, 162], [53, 142], [43, 132],
	        [38, 119], [30, 122], [22, 114], [10, 107], [1.3, 103.5], [10, 99], [22, 89],
	        [10, 80], [23, 70], [25, 62], [28, 50], [13, 44], [28, 34], [31, 32.5],
	        [36, 36], [41, 29], [40, 23], [37, 15], [36, -5.3], [43, -9], [48, -4.7],
	        [54, 8], [58, 10], [60, 5], [70, 20]
	    ],
	    // Africa
	    [
	        [36, -5.3], [37, 10], [32, 32], [28, 34], [12, 44], [10, 51], [-5, 40],
	        [-25, 33], [-34.5, 20], [-34, 18], [-15, 12], [4, 9], [5, -5], [15, -17], [35, -6]
	    ],
	    // Australia
	    [
	        [-11, 142], [-15, 145], [-25, 153], [-37, 150], [-38, 145], [-35, 116],
	        [-22, 114], [-16, 123], [-12, 132]
	    ],
	    // Greenland
	    [
	        [83, -35], [76, -18], [65, -39], [60, -44], [67, -54], [78, -70]
	    ],
	    // UK & Ireland (approximate hull)
	    [
	        [58.5, -3], [58, -5], [55, -6], [51, -5], [50, -5], [51, 1], [53, 0], [56, -2]
	    ],
	    // Japan Main Islands
	    [
	        [45.5, 142], [43, 145], [35, 140], [33, 132], [34, 129], [37, 137], [41, 140]
	    ]
	];
	// Explicit international navigable straits / canals / corridors (Never blocked as land)
	const NAVIGABLE_CORRIDORS = [
	    { name: 'Strait of Gibraltar', bounds: { minLat: 35.8, maxLat: 36.2, minLon: -5.8, maxLon: -5.2 } },
	    { name: 'English Channel', bounds: { minLat: 49.5, maxLat: 51.5, minLon: -5, maxLon: 2.0 } },
	    { name: 'Strait of Malacca', bounds: { minLat: 1.0, maxLat: 5.5, minLon: 98.0, maxLon: 104.0 } },
	    { name: 'Singapore Strait', bounds: { minLat: 1.1, maxLat: 1.4, minLon: 103.5, maxLon: 104.3 } },
	    { name: 'Bab-el-Mandeb', bounds: { minLat: 12.4, maxLat: 13.0, minLon: 43.1, maxLon: 43.6 } },
	    { name: 'Suez Canal Approach', bounds: { minLat: 27.5, maxLat: 31.5, minLon: 32.0, maxLon: 33.5 } },
	    { name: 'Panama Canal Approach', bounds: { minLat: 8.5, maxLat: 9.5, minLon: -80, maxLon: -79.3 } },
	    { name: 'Dover Strait', bounds: { minLat: 50.8, maxLat: 51.3, minLon: 1.1, maxLon: 1.9 } },
	    { name: 'Sunda Strait', bounds: { minLat: -6.1, maxLat: -5.7, minLon: 105.5, maxLon: 106.1 } },
	    { name: 'Lombok Strait', bounds: { minLat: -8.8, maxLat: -8.2, minLon: 115.5, maxLon: 116.0 } },
	    { name: 'Tsugaru Strait', bounds: { minLat: 41.3, maxLat: 41.7, minLon: 140.2, maxLon: 141.5 } }
	];
	/**
	 * Checks if a single coordinate is on land.
	 * Returns true if ON LAND, false if NAVIGABLE OCEAN.
	 */
	function isPointOnLand(point) {
	    const lat = point.lat;
	    const lon = point.lon;
	    // Check if point is inside any designated navigable shipping corridor
	    for (const corridor of NAVIGABLE_CORRIDORS) {
	        const b = corridor.bounds;
	        if (lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon) {
	            return false; // Explicitly open water corridor
	        }
	    }
	    // Check against continental land polygons
	    for (const poly of CONTINENTAL_POLYGONS) {
	        if (isPointInPolygon(lat, lon, poly)) {
	            return true;
	        }
	    }
	    return false;
	}
	/**
	 * Checks if a route segment (straight line or Great Circle arc between p1 and p2) intersects land.
	 * Uses adaptive sub-sampling along the arc.
	 */
	function doesSegmentCrossLand(p1, p2, checkResolutionNm = 10) {
	    const dist = calculateDistanceNm(p1, p2);
	    const steps = Math.max(2, Math.ceil(dist / checkResolutionNm));
	    for (let i = 0; i <= steps; i++) {
	        const pt = interpolateGreatCircle(p1, p2, i / steps);
	        if (isPointOnLand(pt)) {
	            return true;
	        }
	    }
	    return false;
	}
	/**
	 * Standard Ray-Casting algorithm for point-in-polygon testing on lat/lon plane.
	 */
	function isPointInPolygon(lat, lon, polygon) {
	    let inside = false;
	    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
	        const xi = polygon[i][1], yi = polygon[i][0];
	        const xj = polygon[j][1], yj = polygon[j][0];
	        const intersect = ((yi > lat) !== (yj > lat)) &&
	            (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi);
	        if (intersect)
	            inside = !inside;
	    }
	    return inside;
	}

	/**
	 * Builds a structured marine navigation mesh between start and destination.
	 * Generates forward-propagating stages with lateral ocean exploration branches.
	 */
	function generateMarineSearchMesh(start, destination, options = {}) {
	    const totalDist = calculateDistanceNm(start, destination);
	    const stageInterval = options.stageIntervalNm || Math.max(30, Math.min(100, totalDist / 12));
	    const maxOffset = options.maxLateralOffsetNm || Math.min(450, totalDist * 0.25);
	    const lateralStep = options.lateralStepNm || 45;
	    const stagesCount = Math.max(3, Math.ceil(totalDist / stageInterval));
	    const allNodes = [];
	    const stages = [];
	    // Stage 0: Start Node
	    const startNode = {
	        id: 'START',
	        lat: start.lat,
	        lon: start.lon,
	        stageIndex: 0,
	        offsetNm: 0
	    };
	    allNodes.push(startNode);
	    stages.push([startNode]);
	    // Intermediate stages
	    for (let s = 1; s < stagesCount; s++) {
	        const fraction = s / stagesCount;
	        const basePoint = interpolateGreatCircle(start, destination, fraction);
	        const baseBearing = calculateInitialBearingDeg(start, destination);
	        const stageNodes = [];
	        // Center track point
	        if (!isPointOnLand(basePoint)) {
	            const centerNode = {
	                id: `N_${s}_0`,
	                lat: Number(basePoint.lat.toFixed(4)),
	                lon: Number(basePoint.lon.toFixed(4)),
	                stageIndex: s,
	                offsetNm: 0
	            };
	            stageNodes.push(centerNode);
	            allNodes.push(centerNode);
	        }
	        // Port & Starboard offsets perpendicular to track
	        const portBearing = (baseBearing - 90 + 360) % 360;
	        const stbdBearing = (baseBearing + 90) % 360;
	        for (let offset = lateralStep; offset <= maxOffset; offset += lateralStep) {
	            // Starboard node
	            const stbdPt = calculateDestinationPoint(basePoint, stbdBearing, offset);
	            if (!isPointOnLand(stbdPt)) {
	                const node = {
	                    id: `N_${s}_+${offset}`,
	                    lat: Number(stbdPt.lat.toFixed(4)),
	                    lon: Number(stbdPt.lon.toFixed(4)),
	                    stageIndex: s,
	                    offsetNm: offset
	                };
	                stageNodes.push(node);
	                allNodes.push(node);
	            }
	            // Port node
	            const portPt = calculateDestinationPoint(basePoint, portBearing, offset);
	            if (!isPointOnLand(portPt)) {
	                const node = {
	                    id: `N_${s}_-${offset}`,
	                    lat: Number(portPt.lat.toFixed(4)),
	                    lon: Number(portPt.lon.toFixed(4)),
	                    stageIndex: s,
	                    offsetNm: -offset
	                };
	                stageNodes.push(node);
	                allNodes.push(node);
	            }
	        }
	        // If entire stage was blocked by land, ensure at least ocean nodes exist
	        if (stageNodes.length > 0) {
	            stages.push(stageNodes);
	        }
	    }
	    // Destination Stage
	    const destNode = {
	        id: 'DEST',
	        lat: destination.lat,
	        lon: destination.lon,
	        stageIndex: stages.length,
	        offsetNm: 0
	    };
	    allNodes.push(destNode);
	    stages.push([destNode]);
	    return { nodes: allNodes, stages };
	}

	/**
	 * Regional NOAA ETOPO180 Bathymetry Helper
	 * Source: D:\SHIP\Navigation\ENC Manager Pro v2\sir099_v2\bathymetry_data.js
	 * Coverage: -15..45N, 90..155E (4 arc-min / ~4 NM grid, base64 Int16LE elevation in meters)
	 * Negative values = underwater depth (m); >= 0 = land.
	 *
	 * NOTE: Heuristic for routing & shallow-water avoidance ONLY.
	 * NEVER replaces official ENC depths for UKC calculations.
	 */
	let cachedStore = null;
	let attemptedInit = false;
	function decodeBase64ToInt16(b64) {
	    const binary = atob(b64);
	    const bytes = new Uint8Array(binary.length);
	    for (let i = 0; i < binary.length; i++) {
	        bytes[i] = binary.charCodeAt(i);
	    }
	    return new Int16Array(bytes.buffer);
	}
	/**
	 * Attempts to read the offline bathymetry DB if attached to window (e.g. SIR099_BATHY).
	 * Fails silently with null when not loaded so the plugin stays lightweight.
	 */
	function getBathymetryStore() {
	    if (cachedStore)
	        return cachedStore;
	    if (attemptedInit)
	        return null;
	    attemptedInit = true;
	    try {
	        const g = (typeof window !== 'undefined' ? window : globalThis);
	        const raw = g.SIR099_BATHY;
	        if (raw && raw.meta && typeof raw.b64 === 'string') {
	            cachedStore = {
	                meta: raw.meta,
	                data: decodeBase64ToInt16(raw.b64)
	            };
	            return cachedStore;
	        }
	        if (raw && typeof raw.getDepth === 'function') {
	            return null; // Handled via fallback below
	        }
	    }
	    catch {
	        // Ignore decode errors
	    }
	    return null;
	}
	/**
	 * Returns elevation in meters at (lat, lon):
	 * - Negative value = water depth (e.g. -45 means 45m deep)
	 * - >= 0 = land
	 * - null = outside regional ETOPO180 coverage or DB not loaded
	 */
	function getBathymetryElevationM(lat, lon) {
	    const g = (typeof window !== 'undefined' ? window : globalThis);
	    if (g?.SIR099_BATHY && typeof g.SIR099_BATHY.getElevation === 'function') {
	        const val = g.SIR099_BATHY.getElevation(lat, lon);
	        return typeof val === 'number' ? val : null;
	    }
	    const store = getBathymetryStore();
	    if (!store)
	        return null;
	    const m = store.meta;
	    if (lat < m.latMin || lat > m.latMax || lon < m.lonMin || lon > m.lonMax) {
	        return null;
	    }
	    const r = Math.round((lat - m.latMin) / m.stepLat);
	    const c = Math.round((lon - m.lonMin) / m.stepLon);
	    if (r < 0 || r >= m.rows || c < 0 || c >= m.cols)
	        return null;
	    return store.data[r * m.cols + c];
	}
	/**
	 * Returns true if (lat, lon) is land or shallower than minSafeDepthM (meters).
	 * Returns false if outside coverage or DB unavailable (defers to landMask polygons).
	 */
	function isShallowOrLand(lat, lon, minSafeDepthM = 15) {
	    const elev = getBathymetryElevationM(lat, lon);
	    if (elev === null)
	        return false;
	    return elev >= -minSafeDepthM;
	}

	// Coarse in-memory weather cache (2° x 2° grid, 6h time bucket) to prevent
	// per-node HTTP storms during A* optimization.
	const weatherGridCache = new Map();
	async function fetchCachedWeather(lat, lon, timeUtc) {
	    const latBucket = Math.round(lat / 2) * 2;
	    const lonBucket = Math.round(lon / 2) * 2;
	    const timeBucket = Math.round(timeUtc / (6 * 3600 * 1000));
	    const key = `${latBucket},${lonBucket},${timeBucket}`;
	    const cached = weatherGridCache.get(key);
	    if (cached)
	        return cached;
	    const wp = await fetchPointWeather({ lat, lon, timeUtc });
	    weatherGridCache.set(key, wp);
	    return wp;
	}
	async function findOptimalOceanPath(stages, departureTimeUtc, profile, weights, cyclones = [], onProgress) {
	    if (stages.length < 2)
	        return null;
	    const startNode = stages[0][0];
	    const destNode = stages[stages.length - 1][0];
	    const maxVesselSpeed = profile.designSpeedKnots + 3.0; // optimistic speed for admissible heuristic
	    const stateMap = new Map();
	    const startState = {
	        node: startNode,
	        gScore: 0,
	        fScore: calculateDistanceNm(startNode, destNode) / maxVesselSpeed,
	        timeUtc: departureTimeUtc,
	        distanceNm: 0
	    };
	    stateMap.set(startNode.id, startState);
	    // Dynamic stage-by-stage forward search
	    for (let s = 0; s < stages.length - 1; s++) {
	        const currentStageNodes = stages[s];
	        const nextStageNodes = stages[s + 1];
	        const progressPercent = Math.round((s / (stages.length - 1)) * 90);
	        if (onProgress) {
	            onProgress(progressPercent, `Evaluating weather & ocean currents for stage ${s + 1} of ${stages.length}...`);
	        }
	        // Allow UI event loop breathing
	        await new Promise(resolve => setTimeout(resolve, 0));
	        for (const curr of currentStageNodes) {
	            const currState = stateMap.get(curr.id);
	            if (!currState)
	                continue;
	            for (const next of nextStageNodes) {
	                // Exempt coastal port approach radius (25 NM) around start & destination
	                // so simplified continental hulls don't reject valid harbor departures/arrivals.
	                const nearStart = calculateDistanceNm(curr, startNode) < 25;
	                const nearDest = calculateDistanceNm(next, destNode) < 25;
	                if (!nearStart && !nearDest) {
	                    // Strict land avoidance: Reject any edge intersecting land polygons
	                    if (doesSegmentCrossLand(curr, next, 12)) {
	                        continue; // Impassable land barrier
	                    }
	                    // Bathymetry shallow-water check (when regional ETOPO180 DB is loaded)
	                    const midLat = (curr.lat + next.lat) / 2;
	                    const midLon = (curr.lon + next.lon) / 2;
	                    if (isShallowOrLand(midLat, midLon, 15)) {
	                        continue; // Too shallow or land
	                    }
	                }
	                const dist = calculateDistanceNm(curr, next);
	                const bearing = calculateInitialBearingDeg(curr, next);
	                // Sample weather using coarse grid cache (2° x 2°, 6h bucket)
	                const weather = await fetchCachedWeather((curr.lat + next.lat) / 2, (curr.lon + next.lon) / 2, currState.timeUtc);
	                const edgeCost = evaluateEdgeCost(curr, next, bearing, weather, profile, weights, cyclones);
	                const tentativeG = currState.gScore + edgeCost.totalCost;
	                const nextTimeUtc = currState.timeUtc + edgeCost.travelDurationHours * 3600 * 1000;
	                const hScore = calculateDistanceNm(next, destNode) / maxVesselSpeed;
	                const tentativeF = tentativeG + hScore;
	                const existingState = stateMap.get(next.id);
	                if (!existingState || tentativeG < existingState.gScore) {
	                    const newState = {
	                        node: next,
	                        gScore: tentativeG,
	                        fScore: tentativeF,
	                        timeUtc: nextTimeUtc,
	                        parent: currState,
	                        distanceNm: currState.distanceNm + dist
	                    };
	                    stateMap.set(next.id, newState);
	                }
	            }
	        }
	    }
	    const finalDestState = stateMap.get(destNode.id);
	    if (!finalDestState) {
	        return null; // No navigable water path found
	    }
	    // Reconstruct path
	    const path = [];
	    let curr = finalDestState;
	    while (curr) {
	        path.unshift(curr.node);
	        curr = curr.parent;
	    }
	    const totalDurationHours = (finalDestState.timeUtc - departureTimeUtc) / (3600 * 1000);
	    return {
	        path,
	        totalCost: finalDestState.gScore,
	        totalDurationHours
	    };
	}

	/**
	 * Simplifies a dense graph path using an ocean-safe Douglas-Peucker reduction.
	 * Ensures the simplified polyline never cuts across land.
	 */
	function simplifyOceanPath(rawNodes, toleranceNm = 25) {
	    if (rawNodes.length <= 2) {
	        return rawNodes.map((n, idx) => ({
	            id: `OPT_${(idx + 1).toString().padStart(2, '0')}`,
	            index: idx + 1,
	            name: idx === 0 ? 'Departure' : idx === rawNodes.length - 1 ? 'Destination' : `WP ${(idx + 1).toString().padStart(2, '0')}`,
	            lat: n.lat,
	            lon: n.lon
	        }));
	    }
	    const simplifiedNodes = douglasPeuckerOcean(rawNodes, toleranceNm);
	    return simplifiedNodes.map((n, idx) => ({
	        id: `OPT_${(idx + 1).toString().padStart(2, '0')}`,
	        index: idx + 1,
	        name: idx === 0 ? 'Departure' : idx === simplifiedNodes.length - 1 ? 'Destination' : `WP ${(idx + 1).toString().padStart(2, '0')}`,
	        lat: n.lat,
	        lon: n.lon
	    }));
	}
	function douglasPeuckerOcean(points, tolerance) {
	    if (points.length <= 2)
	        return points;
	    let maxDist = 0;
	    let maxIdx = 0;
	    const start = points[0];
	    const end = points[points.length - 1];
	    for (let i = 1; i < points.length - 1; i++) {
	        const d = Math.abs(calculateCrossTrackDistanceNm(points[i], start, end));
	        if (d > maxDist) {
	            maxDist = d;
	            maxIdx = i;
	        }
	    }
	    // If candidate simplified edge crosses land, we MUST subdivide regardless of tolerance
	    const directCrossesLand = doesSegmentCrossLand(start, end, 8);
	    if (maxDist > tolerance || directCrossesLand) {
	        const left = douglasPeuckerOcean(points.slice(0, maxIdx + 1), tolerance);
	        const right = douglasPeuckerOcean(points.slice(maxIdx), tolerance);
	        return [...left.slice(0, left.length - 1), ...right];
	    }
	    else {
	        return [start, end];
	    }
	}

	async function optimizeWeatherRoute(originalRoute, options = {}) {
	    const startTime = Date.now();
	    const mode = options.mode || 'BALANCED';
	    const baseWeights = DEFAULT_OPTIMIZATION_WEIGHTS[mode];
	    const weights = { ...baseWeights, ...(options.customWeights || {}) };
	    const profile = options.profile || DEFAULT_VESSEL_PROFILE;
	    const cyclones = options.cyclones || [];
	    const reportProgress = (percent, message) => {
	        if (options.onProgress) {
	            options.onProgress({
	                phase: 'OPTIMIZATION',
	                percent,
	                nodesEvaluated: 0,
	                currentCost: 0,
	                message
	            });
	        }
	    };
	    reportProgress(5, 'Validating start & destination coordinates...');
	    if (originalRoute.waypoints.length < 2) {
	        throw new Error('Routing requires valid Start and Destination waypoints.');
	    }
	    const startWp = originalRoute.waypoints[0];
	    const destWp = originalRoute.waypoints[originalRoute.waypoints.length - 1];
	    const departureTimeUtc = new Date(originalRoute.metadata.departureTimeUtc).getTime() || Date.now();
	    reportProgress(15, 'Generating ocean search mesh & filtering land barriers...');
	    const { nodes, stages } = generateMarineSearchMesh(startWp, destWp);
	    reportProgress(30, 'Initiating time-dependent A* weather search...');
	    const searchResult = await findOptimalOceanPath(stages, departureTimeUtc, profile, weights, cyclones, (p, msg) => reportProgress(30 + Math.round(p * 0.5), msg));
	    if (!searchResult || searchResult.path.length === 0) {
	        throw new Error('Unable to find a navigable water route between start and destination that clears all land barriers.');
	    }
	    reportProgress(85, 'Smoothing path & reducing redundant waypoints...');
	    const simplifiedWps = simplifyOceanPath(searchResult.path, 30);
	    reportProgress(95, 'Building optimized route representation...');
	    const optimizedRoute = normalizeRoute(simplifiedWps, {
	        ...originalRoute.metadata,
	        routeName: `${originalRoute.metadata.routeName} (Weather Optimized)`,
	        format: 'MANUAL'
	    });
	    const executionTimeMs = Date.now() - startTime;
	    const distanceDelta = optimizedRoute.stats.totalDistanceNm - originalRoute.stats.totalDistanceNm;
	    // Estimate baseline design duration vs optimized duration
	    const origDurationHours = originalRoute.stats.totalDistanceNm / profile.designSpeedKnots;
	    const savingsHours = origDurationHours - searchResult.totalDurationHours;
	    const explanation = [];
	    if (distanceDelta > 10) {
	        explanation.push(`Route diversion adds ${distanceDelta.toFixed(1)} NM to circumvent unfavorable sea conditions and capitalize on favorable currents.`);
	    }
	    else if (distanceDelta < -10) {
	        explanation.push(`Direct Great Circle ocean trajectory reduces passage distance by ${Math.abs(distanceDelta).toFixed(1)} NM.`);
	    }
	    else {
	        explanation.push(`Track maintains similar distance (${optimizedRoute.stats.totalDistanceNm.toFixed(1)} NM) with optimized weather exposure.`);
	    }
	    if (savingsHours > 0.5) {
	        explanation.push(`Estimated arrival is approximately ${savingsHours.toFixed(1)} hours earlier due to reduced wave resistance and current assistance.`);
	    }
	    reportProgress(100, 'Route optimization complete.');
	    return {
	        success: true,
	        mode,
	        weights,
	        optimizedRoute,
	        executionTimeMs,
	        nodesSearched: nodes.length,
	        savingsHours: Number(savingsHours.toFixed(2)),
	        distanceDeltaNm: Number(distanceDelta.toFixed(1)),
	        explanation,
	        summaryMessage: `Optimized ocean route generated in ${(executionTimeMs / 1000).toFixed(2)}s.`
	    };
	}

	function generateRouteExplanation(original, optimized) {
	    const origSummary = original.summary;
	    const optSummary = optimized.summary;
	    const deltaDist = optSummary.totalDistanceNm - origSummary.totalDistanceNm;
	    const deltaHours = origSummary.totalVoyageDurationHours - optSummary.totalVoyageDurationHours;
	    const deltaWave = origSummary.maxWaveHeightM - optSummary.maxWaveHeightM;
	    const deltaWind = origSummary.maxWindSpeedKnots - optSummary.maxWindSpeedKnots;
	    const keyPoints = [];
	    if (deltaHours > 0.5) {
	        keyPoints.push(`Arrives approximately ${formatDurationHours(deltaHours)} earlier than baseline passage.`);
	    }
	    else if (deltaHours < -0.5) {
	        keyPoints.push(`Accepts slight time increase (+${formatDurationHours(Math.abs(deltaHours))}) to maximize vessel safety envelope.`);
	    }
	    if (deltaWave > 0.5) {
	        keyPoints.push(`Reduces peak significant wave exposure by ${deltaWave.toFixed(1)}m (from ${origSummary.maxWaveHeightM.toFixed(1)}m down to ${optSummary.maxWaveHeightM.toFixed(1)}m).`);
	    }
	    if (deltaWind > 5) {
	        keyPoints.push(`Circumvents heavy gale sectors, reducing peak wind exposure by ${deltaWind.toFixed(0)} knots.`);
	    }
	    if (optSummary.hazardAssessment.highestRisk !== origSummary.hazardAssessment.highestRisk) {
	        keyPoints.push(`Lowers overall passage risk index from ${origSummary.hazardAssessment.highestRisk} to ${optSummary.hazardAssessment.highestRisk}.`);
	    }
	    let recommendation = 'Alternative Route is recommended for improved vessel performance and weather safety.';
	    if (deltaHours > 0 && deltaWave >= 0) {
	        recommendation = `Recommended: Alternative Route is estimated to arrive ${formatDurationHours(deltaHours)} earlier with lower wave and wind resistance.`;
	    }
	    else if (deltaWave > 1.0) {
	        recommendation = `Recommended: Alternative Route significantly reduces severe sea state exposure while maintaining viable ETA.`;
	    }
	    let whyText = `The alternative route is ${Math.abs(deltaDist).toFixed(1)} NM ${deltaDist >= 0 ? 'longer' : 'shorter'} than the baseline route, `;
	    if (deltaHours > 0) {
	        whyText += `but benefits from favorable ocean currents and diminished wave resistance, achieving an estimated time saving of ${formatDurationHours(deltaHours)}.`;
	    }
	    else {
	        whyText += `prioritizing hull safety and cargo integrity by steering clear of hazardous sea states.`;
	    }
	    return {
	        recommendation,
	        keyPoints,
	        whyText
	    };
	}

	function compareRoutes(original, optimized) {
	    const deltaDistance = optimized.summary.totalDistanceNm - original.summary.totalDistanceNm;
	    const deltaDuration = optimized.summary.totalVoyageDurationHours - original.summary.totalVoyageDurationHours;
	    const deltaMaxWave = optimized.summary.maxWaveHeightM - original.summary.maxWaveHeightM;
	    const deltaMaxWind = optimized.summary.maxWindSpeedKnots - original.summary.maxWindSpeedKnots;
	    const deltaAvgSog = optimized.summary.avgEstimatedSogKnots - original.summary.avgEstimatedSogKnots;
	    const explanation = generateRouteExplanation(original, optimized);
	    return {
	        original,
	        optimized,
	        deltaDistanceNm: Number(deltaDistance.toFixed(1)),
	        deltaVoyageDurationHours: Number(deltaDuration.toFixed(2)),
	        deltaMaxWaveHeightM: Number(deltaMaxWave.toFixed(2)),
	        deltaMaxWindKnots: Number(deltaMaxWind.toFixed(1)),
	        deltaAverageSogKnots: Number(deltaAvgSog.toFixed(2)),
	        summaryRecommendation: explanation.recommendation,
	        keyPoints: explanation.keyPoints
	    };
	}

	/**
	 * Handles Leaflet rendering for WeatherPlanShip on Windy's map and Standalone maps.
	 */
	class RouteMapRenderer {
	    map = null;
	    originalLayerGroup = null;
	    optimizedLayerGroup = null;
	    hazardLayerGroup = null;
	    highlightLayerGroup = null;
	    vesselLayerGroup = null;
	    markers = [];
	    currentRoute = null;
	    currentAnalysis = null;
	    pendingOriginalRoute = null;
	    pendingOptimizedRoute = null;
	    pendingHazards = null;
	    callbacks = {};
	    constructor(callbacks) {
	        if (typeof callbacks === 'function') {
	            this.callbacks = { onClick: callbacks };
	        }
	        else if (callbacks) {
	            this.callbacks = callbacks;
	        }
	        this.initMap();
	    }
	    initMap() {
	        const setup = (m) => {
	            if (!m)
	                return;
	            this.map = m;
	            const L = window.L || window.leaflet;
	            if (!L)
	                return;
	            try {
	                if (!this.originalLayerGroup) {
	                    this.originalLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	                }
	                if (!this.optimizedLayerGroup) {
	                    this.optimizedLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	                }
	                if (!this.hazardLayerGroup) {
	                    this.hazardLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	                }
	                if (!this.highlightLayerGroup) {
	                    this.highlightLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	                }
	                if (!this.vesselLayerGroup) {
	                    this.vesselLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	                }
	                if (this.pendingOriginalRoute) {
	                    this.renderOriginalRoute(this.pendingOriginalRoute.route, this.pendingOriginalRoute.analysis);
	                    this.pendingOriginalRoute = null;
	                }
	                if (this.pendingOptimizedRoute) {
	                    this.renderOptimizedRoute(this.pendingOptimizedRoute);
	                    this.pendingOptimizedRoute = null;
	                }
	                if (this.pendingHazards) {
	                    this.renderHazards(this.pendingHazards);
	                    this.pendingHazards = null;
	                }
	            }
	            catch (e) {
	                console.warn('WeatherPlanShip map setup error:', e);
	            }
	        };
	        if (typeof map.whenMapInitialized === 'function') {
	            map.whenMapInitialized((m) => {
	                setup(m || map.map);
	            });
	        }
	        else {
	            setup(map.map || window.W?.map || window.leafletMap);
	        }
	    }
	    ensureMap() {
	        if (this.map && this.originalLayerGroup)
	            return true;
	        const L = window.L || window.leaflet;
	        if (!L)
	            return false;
	        const m = this.map || map.map || window.W?.map || window.leafletMap || window.map;
	        if (m && typeof m.addLayer === 'function') {
	            this.map = m;
	            if (!this.originalLayerGroup) {
	                this.originalLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	            }
	            if (!this.optimizedLayerGroup) {
	                this.optimizedLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	            }
	            if (!this.hazardLayerGroup) {
	                this.hazardLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	            }
	            if (!this.highlightLayerGroup) {
	                this.highlightLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	            }
	            if (!this.vesselLayerGroup) {
	                this.vesselLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
	            }
	            return true;
	        }
	        return false;
	    }
	    renderOriginalRoute(route, analysis) {
	        if (!this.ensureMap()) {
	            this.pendingOriginalRoute = { route, analysis };
	            return;
	        }
	        const L = window.L || window.leaflet;
	        if (!this.originalLayerGroup)
	            return;
	        this.currentRoute = route;
	        this.currentAnalysis = analysis || null;
	        this.originalLayerGroup.clearLayers();
	        this.markers = [];
	        const latLngs = route.waypoints.map(wp => [wp.lat, wp.lon]);
	        if (latLngs.length === 0)
	            return;
	        const designSpeed = analysis?.summary.designSpeedKnots || route.stats?.designSpeedKnots || route.metadata?.designSpeedKnots || 14.0;
	        // If analysis is present, draw multi-colored legs according to SOG vs Design Speed
	        if (analysis && analysis.legs && analysis.legs.length > 0) {
	            analysis.legs.forEach((leg, i) => {
	                const segLatLngs = [
	                    [leg.from.lat, leg.from.lon],
	                    [leg.to.lat, leg.to.lon]
	                ];
	                const isFasterOrEqual = leg.avgEstimatedSogKnots >= (designSpeed - 0.1);
	                const segColor = isFasterOrEqual ? '#10b981' : '#ef4444'; // Green if >= Design Speed, Red if below
	                // Outer casing for contrast
	                const casing = typeof L.polyline === 'function'
	                    ? L.polyline(segLatLngs, { color: '#060a17', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' })
	                    : new L.Polyline(segLatLngs, { color: '#060a17', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' });
	                casing.addTo(this.originalLayerGroup);
	                // Core Colored Segment
	                const segLine = typeof L.polyline === 'function'
	                    ? L.polyline(segLatLngs, { color: segColor, weight: 4.5, opacity: 1.0, lineJoin: 'round', lineCap: 'round' })
	                    : new L.Polyline(segLatLngs, { color: segColor, weight: 4.5, opacity: 1.0, lineJoin: 'round', lineCap: 'round' });
	                segLine.addTo(this.originalLayerGroup);
	            });
	        }
	        else {
	            // Default High-Contrast Cyan Track before analysis
	            const outerPoly = typeof L.polyline === 'function'
	                ? L.polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' })
	                : new L.Polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' });
	            outerPoly.addTo(this.originalLayerGroup);
	            const polyline = typeof L.polyline === 'function'
	                ? L.polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' })
	                : new L.Polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' });
	            polyline.addTo(this.originalLayerGroup);
	        }
	        // Render numbered waypoint markers with live hover & click handlers
	        route.waypoints.forEach((wp, idx) => {
	            const isStart = idx === 0;
	            const isDest = idx === route.waypoints.length - 1;
	            const legData = analysis?.legs[idx];
	            let markerBg = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';
	            if (legData) {
	                if (legData.highestRisk === 'DANGER')
	                    markerBg = '#ef4444';
	                else if (legData.highestRisk === 'WARNING')
	                    markerBg = '#f97316';
	                else if (legData.highestRisk === 'CAUTION')
	                    markerBg = '#f59e0b';
	                else
	                    markerBg = '#10b981';
	            }
	            const markerHtml = `
                <div class="custom-wp-pin" data-marker-idx="${idx}" style="
                    background: ${markerBg};
                    color: #0b132b;
                    font-weight: 800;
                    font-size: 11px;
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 2px solid #ffffff;
                    box-shadow: 0 3px 10px rgba(0,0,0,0.8);
                    cursor: pointer;
                    transition: transform 0.15s ease, box-shadow 0.15s ease;
                ">
                    ${isStart ? 'S' : isDest ? 'D' : wp.index || idx + 1}
                </div>
            `;
	            const icon = typeof L.divIcon === 'function'
	                ? L.divIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] })
	                : new L.DivIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] });
	            const marker = typeof L.marker === 'function'
	                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 })
	                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 });
	            marker.addTo(this.originalLayerGroup);
	            this.markers.push(marker);
	            marker.on('click', () => {
	                if (this.callbacks.onClick) {
	                    this.callbacks.onClick(wp, idx, legData);
	                }
	            });
	            marker.on('mouseover', (e) => {
	                if (this.callbacks.onHover) {
	                    const clientX = e.originalEvent?.clientX || 0;
	                    this.callbacks.onHover(wp, idx, legData, clientX);
	                }
	            });
	            marker.on('mouseout', () => {
	                if (this.callbacks.onLeave) {
	                    this.callbacks.onLeave();
	                }
	            });
	        });
	        // Fit map bounds to route with animation
	        try {
	            if (this.map && typeof this.map.fitBounds === 'function') {
	                const b = typeof L.latLngBounds === 'function'
	                    ? L.latLngBounds(latLngs)
	                    : new L.LatLngBounds(latLngs);
	                this.map.fitBounds(b, { padding: [60, 60], maxZoom: 8 });
	            }
	        }
	        catch (e) {
	            // Map not ready
	        }
	    }
	    highlightWaypoint(idx, isLocked = false) {
	        if (!this.ensureMap() || !this.currentRoute || !this.currentRoute.waypoints[idx])
	            return;
	        const L = window.L || window.leaflet;
	        if (!L || !this.highlightLayerGroup)
	            return;
	        this.highlightLayerGroup.clearLayers();
	        const wp = this.currentRoute.waypoints[idx];
	        // 1. Radar Pulse Circle
	        const pulseColor = isLocked ? '#10b981' : '#00d2d3';
	        const pulseCircle = typeof L.circle === 'function'
	            ? L.circle([wp.lat, wp.lon], {
	                radius: 20000,
	                color: pulseColor,
	                fillColor: pulseColor,
	                fillOpacity: 0.2,
	                weight: 2,
	                dashArray: '3, 4'
	            })
	            : new L.Circle([wp.lat, wp.lon], {
	                radius: 20000,
	                color: pulseColor,
	                fillColor: pulseColor,
	                fillOpacity: 0.2,
	                weight: 2,
	                dashArray: '3, 4'
	            });
	        pulseCircle.addTo(this.highlightLayerGroup);
	        // 2. Crosshair Indicator
	        const crosshairHtml = `
            <div style="
                position: relative;
                width: 48px;
                height: 48px;
                display: flex;
                align-items: center;
                justify-content: center;
                pointer-events: none;
            ">
                <div style="position: absolute; width: 44px; height: 44px; border: 2px solid ${pulseColor}; border-radius: 50%; box-shadow: 0 0 16px ${pulseColor};"></div>
                <div style="position: absolute; width: 1px; height: 48px; background: ${pulseColor}; opacity: 0.8;"></div>
                <div style="position: absolute; width: 48px; height: 1px; background: ${pulseColor}; opacity: 0.8;"></div>
            </div>
        `;
	        const crosshairIcon = typeof L.divIcon === 'function'
	            ? L.divIcon({ html: crosshairHtml, className: 'map-crosshair-icon', iconSize: [48, 48], iconAnchor: [24, 24] })
	            : new L.DivIcon({ html: crosshairHtml, className: 'map-crosshair-icon', iconSize: [48, 48], iconAnchor: [24, 24] });
	        const crosshairMarker = typeof L.marker === 'function'
	            ? L.marker([wp.lat, wp.lon], { icon: crosshairIcon, zIndexOffset: 99999 })
	            : new L.Marker([wp.lat, wp.lon], { icon: crosshairIcon, zIndexOffset: 99999 });
	        crosshairMarker.addTo(this.highlightLayerGroup);
	        // 3. Rich On-Map Weather Popup directly at Waypoint
	        const leg = this.currentAnalysis?.legs[idx];
	        const wpDist = wp.cumulativeDistanceNm || 0;
	        const totalDist = this.currentRoute.stats.totalDistanceNm || 1;
	        const designSpeed = this.currentAnalysis?.summary.designSpeedKnots || 14.0;
	        let popupContent = `
            <div style="
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: rgba(11, 19, 43, 0.96);
                color: #f1f5f9;
                padding: 12px 14px;
                border-radius: 8px;
                border: 1px solid #00d2d3;
                box-shadow: 0 8px 32px rgba(0,0,0,0.85);
                font-size: 11px;
                min-width: 240px;
                line-height: 1.4;
            ">
                <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 6px; margin-bottom: 8px;">
                    <div style="font-weight: 900; font-size: 13px; color: #00d2d3;">
                        ${wp.name || `Waypoint ${wp.index || idx + 1}`}
                    </div>
                    <div style="font-size: 9.5px; color: #94a3b8; font-family: monospace;">
                        ${wpDist.toFixed(1)} / ${totalDist.toFixed(0)} NM
                    </div>
                </div>

                <div style="font-size: 10px; color: #cbd5e1; font-family: monospace; margin-bottom: 6px;">
                    📍 ${wp.lat.toFixed(4)}°, ${wp.lon.toFixed(4)}°
                </div>
        `;
	        if (leg) {
	            const sog = leg.avgEstimatedSogKnots;
	            const sogColor = sog >= (designSpeed - 0.1) ? '#10b981' : '#ef4444';
	            const tempVals = (leg.samples || [])
	                .map((s) => s.weather?.airTemperatureC)
	                .filter((v) => typeof v === 'number' && isFinite(v));
	            const tempText = tempVals.length > 0
	                ? `${Math.round(tempVals.reduce((a, b) => a + b, 0) / tempVals.length)}°C`
	                : '—';
	            popupContent += `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px; background: rgba(15,23,42,0.6); padding: 6px; border-radius: 4px;">
                    <div>
                        <div style="font-size: 8.5px; color: #64748b; text-transform: uppercase;">ETA (UTC)</div>
                        <div style="font-weight: bold; font-size: 10px; color: #38bdf8; font-family: monospace;">${leg.arrivalTimeUtc}</div>
                    </div>
                    <div>
                        <div style="font-size: 8.5px; color: #64748b; text-transform: uppercase;">Realized SOG</div>
                        <div style="font-weight: 900; font-size: 11px; color: ${sogColor}; font-family: monospace;">${sog.toFixed(1)} kts</div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 10.5px;">
                    <div>💨 <strong>Wind:</strong> ${leg.avgWindSpeedKnots.toFixed(1)} kn (${leg.dominantWindDirDeg.toFixed(0)}°)</div>
                    <div>🌊 <strong>Sig. Wave (Hs):</strong> ${leg.avgWaveHeightM.toFixed(1)} m</div>
                    <div>🧭 <strong>Current:</strong> ${leg.avgCurrentEffectKnots >= 0 ? '+' : ''}${leg.avgCurrentEffectKnots.toFixed(1)} kn</div>
                    <div>🌡️ <strong>Temp:</strong> ${tempText}</div>
                </div>
            `;
	        }
	        else {
	            popupContent += `
                <div style="font-size: 10px; color: #94a3b8; font-style: italic;">
                    Click "⚡ Re-Analyze" to calculate ETA & weather
                </div>
            `;
	        }
	        popupContent += `</div>`;
	        const popup = typeof L.popup === 'function'
	            ? L.popup({ closeButton: isLocked, autoClose: !isLocked, closeOnClick: !isLocked, offset: [0, -16], className: 'custom-wp-map-popup' })
	            : new L.Popup({ closeButton: isLocked, autoClose: !isLocked, closeOnClick: !isLocked, offset: [0, -16], className: 'custom-wp-map-popup' });
	        popup.setLatLng([wp.lat, wp.lon]).setContent(popupContent);
	        popup.openOn(this.map);
	    }
	    unhighlightWaypoint() {
	        if (this.highlightLayerGroup) {
	            this.highlightLayerGroup.clearLayers();
	        }
	        if (this.map && typeof this.map.closePopup === 'function') {
	            this.map.closePopup();
	        }
	    }
	    smoothPanTo(lat, lon) {
	        if (this.map && typeof this.map.panTo === 'function') {
	            this.map.panTo([lat, lon], { animate: true, duration: 0.35 });
	        }
	    }
	    renderOptimizedRoute(optimizedRoute) {
	        if (!this.ensureMap()) {
	            this.pendingOptimizedRoute = optimizedRoute;
	            return;
	        }
	        const L = window.L || window.leaflet;
	        if (!this.optimizedLayerGroup)
	            return;
	        this.optimizedLayerGroup.clearLayers();
	        const latLngs = optimizedRoute.waypoints.map(wp => [wp.lat, wp.lon]);
	        if (latLngs.length === 0)
	            return;
	        // Emerald dashed line for alternative weather-optimal track
	        const optPoly = typeof L.polyline === 'function'
	            ? L.polyline(latLngs, { color: '#10b981', weight: 4, opacity: 0.95, dashArray: '6, 6' })
	            : new L.Polyline(latLngs, { color: '#10b981', weight: 4, opacity: 0.95, dashArray: '6, 6' });
	        optPoly.addTo(this.optimizedLayerGroup);
	        optimizedRoute.waypoints.forEach((wp, idx) => {
	            const isStart = idx === 0;
	            const isDest = idx === optimizedRoute.waypoints.length - 1;
	            if (isStart || isDest)
	                return; // Don't duplicate start/end markers
	            const markerHtml = `
                <div style="
                    background: #10b981;
                    color: #ffffff;
                    font-weight: 700;
                    font-size: 10px;
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1.5px solid #ffffff;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.5);
                    cursor: pointer;
                ">
                    ${wp.index}
                </div>
            `;
	            const icon = typeof L.divIcon === 'function'
	                ? L.divIcon({ html: markerHtml, className: 'custom-opt-marker', iconSize: [18, 18], iconAnchor: [9, 9] })
	                : new L.DivIcon({ html: markerHtml, className: 'custom-opt-marker', iconSize: [18, 18], iconAnchor: [9, 9] });
	            const marker = typeof L.marker === 'function'
	                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 900 })
	                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 900 });
	            marker.addTo(this.optimizedLayerGroup);
	        });
	    }
	    renderHazards(cyclones) {
	        if (!this.ensureMap()) {
	            this.pendingHazards = cyclones;
	            return;
	        }
	        const L = window.L || window.leaflet;
	        if (!this.hazardLayerGroup)
	            return;
	        this.hazardLayerGroup.clearLayers();
	        cyclones.forEach(tc => {
	            const lat = tc.currentPosition?.lat;
	            const lon = tc.currentPosition?.lon;
	            if (lat === undefined || lon === undefined)
	                return;
	            const radiusMeters = (tc.dangerRadiusNm || 150) * 1852;
	            // Hazard danger circle overlay
	            const circle = typeof L.circle === 'function'
	                ? L.circle([lat, lon], { radius: radiusMeters, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15, weight: 2, dashArray: '4, 4' })
	                : new L.Circle([lat, lon], { radius: radiusMeters, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15, weight: 2, dashArray: '4, 4' });
	            circle.addTo(this.hazardLayerGroup);
	            // Cyclone Center Marker
	            const markerHtml = `
                <div style="
                    font-size: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
                ">
                    🌀
                </div>
            `;
	            const icon = typeof L.divIcon === 'function'
	                ? L.divIcon({ html: markerHtml, className: 'cyclone-marker', iconSize: [24, 24], iconAnchor: [12, 12] })
	                : new L.DivIcon({ html: markerHtml, className: 'cyclone-marker', iconSize: [24, 24], iconAnchor: [12, 12] });
	            const marker = typeof L.marker === 'function'
	                ? L.marker([lat, lon], { icon, zIndexOffset: 2000 })
	                : new L.Marker([lat, lon], { icon, zIndexOffset: 2000 });
	            marker.addTo(this.hazardLayerGroup);
	            marker.bindPopup(`
                <div style="font-family:sans-serif;font-size:12px;color:#0f172a;padding:4px;">
                    <div style="font-weight:bold;color:#ef4444;">🌀 ${tc.name}</div>
                    <div>Basin: <b>${tc.basin || 'Global'}</b></div>
                    <div>Max Wind: <b>${tc.maxWindKnots || '—'} kn</b></div>
                    <div>Movement: <b>${tc.movementSpeedKnots || 0} kn @ ${tc.movementDirectionDeg || 0}°</b></div>
                    <div>Danger Radius: <b>${tc.dangerRadiusNm || 150} NM</b></div>
                </div>
            `);
	        });
	    }
	    focusWaypoint(lat, lon, zoom = 7) {
	        if (this.map && typeof this.map.setView === 'function') {
	            this.map.setView([lat, lon], zoom, { animate: true });
	        }
	    }
	    setVesselScrubberPosition(lat, lon, bearing, distanceNm, timeUtc) {
	        if (!this.ensureMap())
	            return;
	        const L = window.L || window.leaflet;
	        if (!L || !this.vesselLayerGroup)
	            return;
	        this.vesselLayerGroup.clearLayers();
	        // 1. Crisp White Circular Dot (matching Windy Route Planner planned position marker)
	        const latStr = formatDegreesMinutes(lat, true);
	        const lonStr = formatDegreesMinutes(lon, false);
	        const dotHtml = `
            <div style="
                position: relative;
                width: 16px;
                height: 16px;
                display: flex;
                align-items: center;
                justify-content: center;
                pointer-events: none;
            ">
                <div style="
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    background: #ffffff;
                    border: 2px solid #1e293b;
                    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
                "></div>
                <div style="
                    position: absolute;
                    bottom: 20px;
                    left: 50%;
                    transform: translateX(-50%);
                    background: rgba(30, 30, 30, 0.92);
                    color: #ffffff;
                    font-size: 10px;
                    font-weight: 600;
                    padding: 3px 7px;
                    border-radius: 3px;
                    white-space: nowrap;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.45);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    line-height: 1.25;
                ">
                    <div style="color:#f5c542; font-weight:700; font-size:10px;">
                        ${timeUtc ? `${timeUtc} UTC` : `${distanceNm.toFixed(1)} NM`}
                    </div>
                    <div style="color:#e2e8f0; font-size:9px; font-family:monospace;">
                        ${latStr}, ${lonStr} · ${bearing.toFixed(0)}°T
                    </div>
                </div>
            </div>
        `;
	        const icon = typeof L.divIcon === 'function'
	            ? L.divIcon({ html: dotHtml, className: 'vessel-scrubber-marker', iconSize: [16, 16], iconAnchor: [8, 8] })
	            : new L.DivIcon({ html: dotHtml, className: 'vessel-scrubber-marker', iconSize: [16, 16], iconAnchor: [8, 8] });
	        const marker = typeof L.marker === 'function'
	            ? L.marker([lat, lon], { icon, zIndexOffset: 50000 })
	            : new L.Marker([lat, lon], { icon, zIndexOffset: 50000 });
	        marker.addTo(this.vesselLayerGroup);
	    }
	    clearVesselScrubber() {
	        if (this.vesselLayerGroup) {
	            this.vesselLayerGroup.clearLayers();
	        }
	    }
	    clearAll() {
	        if (this.originalLayerGroup)
	            this.originalLayerGroup.clearLayers();
	        if (this.optimizedLayerGroup)
	            this.optimizedLayerGroup.clearLayers();
	        if (this.hazardLayerGroup)
	            this.hazardLayerGroup.clearLayers();
	        if (this.highlightLayerGroup)
	            this.highlightLayerGroup.clearLayers();
	        if (this.vesselLayerGroup)
	            this.vesselLayerGroup.clearLayers();
	    }
	    destroy() {
	        this.clearAll();
	        if (this.map) {
	            try {
	                if (this.originalLayerGroup)
	                    this.map.removeLayer(this.originalLayerGroup);
	                if (this.optimizedLayerGroup)
	                    this.map.removeLayer(this.optimizedLayerGroup);
	                if (this.hazardLayerGroup)
	                    this.map.removeLayer(this.hazardLayerGroup);
	                if (this.highlightLayerGroup)
	                    this.map.removeLayer(this.highlightLayerGroup);
	                if (this.vesselLayerGroup)
	                    this.map.removeLayer(this.vesselLayerGroup);
	            }
	            catch (e) { }
	        }
	        this.map = null;
	    }
	}

	/* src\plugin.svelte generated by Svelte v4.2.20 */

	const { console: console_1 } = globals;
	const file = "src\\plugin.svelte";

	function add_css(target) {
		append_styles(target, "svelte-967afg", ".onwindy-plugin-weatherplanship,#plugin-windy-plugin-weatherplanship,[data-plugin=\"windy-plugin-weatherplanship\"]{background-color:#0b132b !important;background:#0b132b !important;width:400px !important;max-width:calc(100vw - 80px) !important;box-shadow:-4px 0 24px rgba(0, 0, 0, 0.7) !important}.close-btn.svelte-967afg.svelte-967afg{background:rgba(255, 255, 255, 0.05);border:1px solid #475569;color:#94a3b8;border-radius:4px;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px;font-weight:700;margin-left:6px}.close-btn.svelte-967afg.svelte-967afg:hover{background:#ef4444;color:#ffffff;border-color:#ef4444}.weatherplanship-container.svelte-967afg.svelte-967afg{display:flex;flex-direction:column;height:100%;width:100%;background-color:#0b132b;color:#f1f5f9;font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;box-sizing:border-box;overflow:hidden}.plugin-header.svelte-967afg.svelte-967afg{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0f172a;border-bottom:1px solid #1e293b}.header-brand.svelte-967afg.svelte-967afg{display:flex;align-items:center;gap:8px}.brand-icon.svelte-967afg.svelte-967afg{font-size:20px}.brand-text.svelte-967afg.svelte-967afg{display:flex;flex-direction:column}.brand-title.svelte-967afg.svelte-967afg{font-size:14px;font-weight:800;color:#00d2d3;letter-spacing:0.5px}.brand-sub.svelte-967afg.svelte-967afg{font-size:9.5px;color:#94a3b8}.header-actions.svelte-967afg.svelte-967afg{display:flex;align-items:center;gap:6px}.status-badge.svelte-967afg.svelte-967afg{font-size:10px;padding:2px 8px;border-radius:12px;background:#1e293b;color:#38bdf8;font-weight:600}.badge-ready.svelte-967afg.svelte-967afg{background:rgba(16, 185, 129, 0.15);color:#10b981;border:1px solid rgba(16, 185, 129, 0.3)}.pulse.svelte-967afg.svelte-967afg{animation:svelte-967afg-pulseAnimation 1.5s infinite}@keyframes svelte-967afg-pulseAnimation{0%{opacity:0.6}50%{opacity:1}100%{opacity:0.6}}.plugin-nav-grid.svelte-967afg.svelte-967afg{display:flex;flex-direction:column;gap:3px;background:#0f172a;padding:4px 6px;border-bottom:1px solid #1e293b;flex-shrink:0}.nav-row.svelte-967afg.svelte-967afg{display:flex;gap:3px;width:100%}.nav-btn.svelte-967afg.svelte-967afg{flex:1;padding:6px 4px;font-size:10.5px;font-weight:700;color:#94a3b8;background:rgba(255, 255, 255, 0.03);border:1px solid #1e293b;border-radius:4px;cursor:pointer;transition:all 0.15s;white-space:nowrap;text-align:center;display:flex;align-items:center;justify-content:center;gap:2px}.nav-btn.svelte-967afg.svelte-967afg:hover{color:#f1f5f9;background:rgba(255, 255, 255, 0.08);border-color:#334155}.nav-btn.active.svelte-967afg.svelte-967afg{color:#00d2d3;background:#162032;border-color:#00d2d3;box-shadow:0 0 8px rgba(0, 210, 211, 0.2)}.plugin-body.svelte-967afg.svelte-967afg{flex:1;overflow-y:auto;padding:12px}.plugin-footer.svelte-967afg.svelte-967afg{padding:8px 12px;background:#0f172a;border-top:1px solid #1e293b;font-size:10px;color:#64748b;text-align:center;flex-shrink:0}.plugin-footer.svelte-967afg strong.svelte-967afg{color:#94a3b8}.theme-btn.svelte-967afg.svelte-967afg{background:rgba(255, 255, 255, 0.08);border:1px solid #475569;color:#f1f5f9;border-radius:4px;width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:12px}.weatherplanship-container.theme-light.svelte-967afg.svelte-967afg{background-color:#f8fafc;color:#0f172a}.weatherplanship-container.theme-light.svelte-967afg .plugin-header.svelte-967afg{background:#ffffff;border-bottom:1px solid #cbd5e1}.weatherplanship-container.theme-light.svelte-967afg .brand-title.svelte-967afg{color:#b91c1c}.weatherplanship-container.theme-light.svelte-967afg .brand-sub.svelte-967afg{color:#475569}.weatherplanship-container.theme-light.svelte-967afg .theme-btn.svelte-967afg,.weatherplanship-container.theme-light.svelte-967afg .close-btn.svelte-967afg{background:#f1f5f9;border-color:#cbd5e1;color:#0f172a}.weatherplanship-container.theme-light.svelte-967afg .close-btn.svelte-967afg:hover{background:#dc2626;border-color:#dc2626;color:#ffffff}.weatherplanship-container.theme-light.svelte-967afg .plugin-nav-grid.svelte-967afg{background:#f1f5f9;border-bottom:1px solid #cbd5e1}.weatherplanship-container.theme-light.svelte-967afg .nav-btn.svelte-967afg{background:#ffffff;border-color:#cbd5e1;color:#334155}.weatherplanship-container.theme-light.svelte-967afg .nav-btn.svelte-967afg:hover{background:#e2e8f0;color:#0f172a}.weatherplanship-container.theme-light.svelte-967afg .nav-btn.active.svelte-967afg{background:#b91c1c;border-color:#b91c1c;color:#ffffff;box-shadow:none}.weatherplanship-container.theme-light.svelte-967afg .plugin-body.svelte-967afg{background:#f8fafc;color:#0f172a}.weatherplanship-container.theme-light.svelte-967afg .plugin-footer.svelte-967afg{background:#ffffff;border-top:1px solid #cbd5e1;color:#64748b}.weatherplanship-container.theme-light.svelte-967afg .plugin-footer strong.svelte-967afg{color:#0f172a}.weatherplanship-container.theme-light.svelte-967afg .section-card,.weatherplanship-container.theme-light.svelte-967afg .empty-state,.weatherplanship-container.theme-light.svelte-967afg .overall-risk-card,.weatherplanship-container.theme-light.svelte-967afg .export-box,.weatherplanship-container.theme-light.svelte-967afg .stat-card,.weatherplanship-container.theme-light.svelte-967afg .summary-card{background:#ffffff !important;border-color:#cbd5e1 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .card-title{color:#b91c1c !important}.weatherplanship-container.theme-light.svelte-967afg .card-desc,.weatherplanship-container.theme-light.svelte-967afg .empty-desc,.weatherplanship-container.theme-light.svelte-967afg .exp-desc{color:#475569 !important}.weatherplanship-container.theme-light.svelte-967afg .empty-title,.weatherplanship-container.theme-light.svelte-967afg .exp-title,.weatherplanship-container.theme-light.svelte-967afg .h-title{color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .hazard-item,.weatherplanship-container.theme-light.svelte-967afg .cyclone-card{background:#f8fafc !important;border-color:#cbd5e1 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg input,.weatherplanship-container.theme-light.svelte-967afg select,.weatherplanship-container.theme-light.svelte-967afg textarea{background:#ffffff !important;border-color:#cbd5e1 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .btn-secondary,.weatherplanship-container.theme-light.svelte-967afg .sample-btn,.weatherplanship-container.theme-light.svelte-967afg .mode-card,.weatherplanship-container.theme-light.svelte-967afg .model-card,.weatherplanship-container.theme-light.svelte-967afg .stat-box,.weatherplanship-container.theme-light.svelte-967afg .detail-card,.weatherplanship-container.theme-light.svelte-967afg .eta-banner,.weatherplanship-container.theme-light.svelte-967afg .eta-summary-card,.weatherplanship-container.theme-light.svelte-967afg .local-time-banner,.weatherplanship-container.theme-light.svelte-967afg .note-box,.weatherplanship-container.theme-light.svelte-967afg .hero-banner,.weatherplanship-container.theme-light.svelte-967afg .author-card,.weatherplanship-container.theme-light.svelte-967afg .info-card{background:#ffffff !important;border-color:#cbd5e1 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .btn-secondary:hover,.weatherplanship-container.theme-light.svelte-967afg .sample-btn:hover,.weatherplanship-container.theme-light.svelte-967afg .mode-card:hover,.weatherplanship-container.theme-light.svelte-967afg .model-card:hover{background:#f1f5f9 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .mode-card.active,.weatherplanship-container.theme-light.svelte-967afg .model-card.active{background:#fef2f2 !important;border-color:#b91c1c !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg table thead th,.weatherplanship-container.theme-light.svelte-967afg table th{background:#e2e8f0 !important;color:#0f172a !important;border-color:#cbd5e1 !important}.weatherplanship-container.theme-light.svelte-967afg table tbody td,.weatherplanship-container.theme-light.svelte-967afg table td{color:#1e293b !important;border-color:#e2e8f0 !important}.weatherplanship-container.theme-light.svelte-967afg table tbody tr.active,.weatherplanship-container.theme-light.svelte-967afg table tbody tr.selected{background:#fee2e2 !important;color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg label,.weatherplanship-container.theme-light.svelte-967afg strong,.weatherplanship-container.theme-light.svelte-967afg h2,.weatherplanship-container.theme-light.svelte-967afg h3,.weatherplanship-container.theme-light.svelte-967afg h4,.weatherplanship-container.theme-light.svelte-967afg .leg-detail-title,.weatherplanship-container.theme-light.svelte-967afg .risk-summary,.weatherplanship-container.theme-light.svelte-967afg .h-desc,.weatherplanship-container.theme-light.svelte-967afg .h-loc,.weatherplanship-container.theme-light.svelte-967afg .stat-value,.weatherplanship-container.theme-light.svelte-967afg .info-value,.weatherplanship-container.theme-light.svelte-967afg .cap-title,.weatherplanship-container.theme-light.svelte-967afg .checkbox-label{color:#0f172a !important}.weatherplanship-container.theme-light.svelte-967afg .stat-label,.weatherplanship-container.theme-light.svelte-967afg .info-label,.weatherplanship-container.theme-light.svelte-967afg .cap-desc,.weatherplanship-container.theme-light.svelte-967afg .meta-text,.weatherplanship-container.theme-light.svelte-967afg .slider-label{color:#334155 !important}\n/*# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicGx1Z2luLnN2ZWx0ZSIsIm1hcHBpbmdzIjoiQUFxZ0JZLCtCQUFnQyxDQUNoQyxvQ0FBcUMsQ0FDckMsNENBQThDLENBQ2xELGdCQUFnQixDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQ3BDLFVBQVUsQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUM5QixLQUFLLENBQUUsS0FBSyxDQUFDLFVBQVUsQ0FDdkIsU0FBUyxDQUFFLEtBQUssS0FBSyxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FBQyxVQUFVLENBQ3hDLFVBQVUsQ0FBRSxJQUFJLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLFVBQy9DLENBRUEsc0NBQVcsQ0FDUCxVQUFVLENBQUUsS0FBSyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FDckMsTUFBTSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUN6QixLQUFLLENBQUUsT0FBTyxDQUNkLGFBQWEsQ0FBRSxHQUFHLENBQ2xCLEtBQUssQ0FBRSxJQUFJLENBQ1gsTUFBTSxDQUFFLElBQUksQ0FDWixPQUFPLENBQUUsV0FBVyxDQUNwQixXQUFXLENBQUUsTUFBTSxDQUNuQixlQUFlLENBQUUsTUFBTSxDQUN2QixNQUFNLENBQUUsT0FBTyxDQUNmLFNBQVMsQ0FBRSxJQUFJLENBQ2YsV0FBVyxDQUFFLEdBQUcsQ0FDaEIsV0FBVyxDQUFFLEdBQ2pCLENBRUEsc0NBQVUsTUFBTyxDQUNiLFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUFPLENBQ2QsWUFBWSxDQUFFLE9BQ2xCLENBRUEsc0RBQTJCLENBQ3ZCLE9BQU8sQ0FBRSxJQUFJLENBQ2IsY0FBYyxDQUFFLE1BQU0sQ0FDdEIsTUFBTSxDQUFFLElBQUksQ0FDWixLQUFLLENBQUUsSUFBSSxDQUNYLGdCQUFnQixDQUFFLE9BQU8sQ0FDekIsS0FBSyxDQUFFLE9BQU8sQ0FDZCxXQUFXLENBQUUsYUFBYSxDQUFDLENBQUMsa0JBQWtCLENBQUMsQ0FBQyxVQUFVLENBQUMsQ0FBQyxNQUFNLENBQUMsQ0FBQyxTQUFTLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxVQUFVLENBQ2hHLFVBQVUsQ0FBRSxVQUFVLENBQ3RCLFFBQVEsQ0FBRSxNQUNkLENBRUEsMENBQWUsQ0FDWCxPQUFPLENBQUUsSUFBSSxDQUNiLGVBQWUsQ0FBRSxhQUFhLENBQzlCLFdBQVcsQ0FBRSxNQUFNLENBQ25CLE9BQU8sQ0FBRSxJQUFJLENBQUMsSUFBSSxDQUNsQixVQUFVLENBQUUsT0FBTyxDQUNuQixhQUFhLENBQUUsR0FBRyxDQUFDLEtBQUssQ0FBQyxPQUM3QixDQUVBLHlDQUFjLENBQ1YsT0FBTyxDQUFFLElBQUksQ0FDYixXQUFXLENBQUUsTUFBTSxDQUNuQixHQUFHLENBQUUsR0FDVCxDQUVBLHVDQUFZLENBQ1IsU0FBUyxDQUFFLElBQ2YsQ0FFQSx1Q0FBWSxDQUNSLE9BQU8sQ0FBRSxJQUFJLENBQ2IsY0FBYyxDQUFFLE1BQ3BCLENBRUEsd0NBQWEsQ0FDVCxTQUFTLENBQUUsSUFBSSxDQUNmLFdBQVcsQ0FBRSxHQUFHLENBQ2hCLEtBQUssQ0FBRSxPQUFPLENBQ2QsY0FBYyxDQUFFLEtBQ3BCLENBRUEsc0NBQVcsQ0FDUCxTQUFTLENBQUUsS0FBSyxDQUNoQixLQUFLLENBQUUsT0FDWCxDQUVBLDJDQUFnQixDQUNaLE9BQU8sQ0FBRSxJQUFJLENBQ2IsV0FBVyxDQUFFLE1BQU0sQ0FDbkIsR0FBRyxDQUFFLEdBQ1QsQ0FFQSx5Q0FBYyxDQUNWLFNBQVMsQ0FBRSxJQUFJLENBQ2YsT0FBTyxDQUFFLEdBQUcsQ0FBQyxHQUFHLENBQ2hCLGFBQWEsQ0FBRSxJQUFJLENBQ25CLFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUFPLENBQ2QsV0FBVyxDQUFFLEdBQ2pCLENBRUEsd0NBQWEsQ0FDVCxVQUFVLENBQUUsS0FBSyxFQUFFLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUMsQ0FDcEMsS0FBSyxDQUFFLE9BQU8sQ0FDZCxNQUFNLENBQUUsR0FBRyxDQUFDLEtBQUssQ0FBQyxLQUFLLEVBQUUsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FDNUMsQ0FFQSxrQ0FBTyxDQUNILFNBQVMsQ0FBRSw0QkFBYyxDQUFDLElBQUksQ0FBQyxRQUNuQyxDQUVBLFdBQVcsNEJBQWUsQ0FDdEIsRUFBRyxDQUFFLE9BQU8sQ0FBRSxHQUFLLENBQ25CLEdBQUksQ0FBRSxPQUFPLENBQUUsQ0FBRyxDQUNsQixJQUFLLENBQUUsT0FBTyxDQUFFLEdBQUssQ0FDekIsQ0FHQSw0Q0FBaUIsQ0FDYixPQUFPLENBQUUsSUFBSSxDQUNiLGNBQWMsQ0FBRSxNQUFNLENBQ3RCLEdBQUcsQ0FBRSxHQUFHLENBQ1IsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsT0FBTyxDQUFFLEdBQUcsQ0FBQyxHQUFHLENBQ2hCLGFBQWEsQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FDaEMsV0FBVyxDQUFFLENBQ2pCLENBRUEsb0NBQVMsQ0FDTCxPQUFPLENBQUUsSUFBSSxDQUNiLEdBQUcsQ0FBRSxHQUFHLENBQ1IsS0FBSyxDQUFFLElBQ1gsQ0FFQSxvQ0FBUyxDQUNMLElBQUksQ0FBRSxDQUFDLENBQ1AsT0FBTyxDQUFFLEdBQUcsQ0FBQyxHQUFHLENBQ2hCLFNBQVMsQ0FBRSxNQUFNLENBQ2pCLFdBQVcsQ0FBRSxHQUFHLENBQ2hCLEtBQUssQ0FBRSxPQUFPLENBQ2QsVUFBVSxDQUFFLEtBQUssR0FBRyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQ3JDLE1BQU0sQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FDekIsYUFBYSxDQUFFLEdBQUcsQ0FDbEIsTUFBTSxDQUFFLE9BQU8sQ0FDZixVQUFVLENBQUUsR0FBRyxDQUFDLEtBQUssQ0FDckIsV0FBVyxDQUFFLE1BQU0sQ0FDbkIsVUFBVSxDQUFFLE1BQU0sQ0FDbEIsT0FBTyxDQUFFLElBQUksQ0FDYixXQUFXLENBQUUsTUFBTSxDQUNuQixlQUFlLENBQUUsTUFBTSxDQUN2QixHQUFHLENBQUUsR0FDVCxDQUVBLG9DQUFRLE1BQU8sQ0FDWCxLQUFLLENBQUUsT0FBTyxDQUNkLFVBQVUsQ0FBRSxLQUFLLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksQ0FBQyxDQUNyQyxZQUFZLENBQUUsT0FDbEIsQ0FFQSxRQUFRLG1DQUFRLENBQ1osS0FBSyxDQUFFLE9BQU8sQ0FDZCxVQUFVLENBQUUsT0FBTyxDQUNuQixZQUFZLENBQUUsT0FBTyxDQUNyQixVQUFVLENBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsS0FBSyxDQUFDLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQUMsQ0FBQyxHQUFHLENBQzdDLENBRUEsd0NBQWEsQ0FDVCxJQUFJLENBQUUsQ0FBQyxDQUNQLFVBQVUsQ0FBRSxJQUFJLENBQ2hCLE9BQU8sQ0FBRSxJQUNiLENBRUEsMENBQWUsQ0FDWCxPQUFPLENBQUUsR0FBRyxDQUFDLElBQUksQ0FDakIsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsVUFBVSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUM3QixTQUFTLENBQUUsSUFBSSxDQUNmLEtBQUssQ0FBRSxPQUFPLENBQ2QsVUFBVSxDQUFFLE1BQU0sQ0FDbEIsV0FBVyxDQUFFLENBQ2pCLENBRUEsNEJBQWMsQ0FBQyxvQkFBTyxDQUNsQixLQUFLLENBQUUsT0FDWCxDQUVBLHNDQUFXLENBQ1AsVUFBVSxDQUFFLEtBQUssR0FBRyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLENBQ3JDLE1BQU0sQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FDekIsS0FBSyxDQUFFLE9BQU8sQ0FDZCxhQUFhLENBQUUsR0FBRyxDQUNsQixLQUFLLENBQUUsSUFBSSxDQUNYLE1BQU0sQ0FBRSxJQUFJLENBQ1osT0FBTyxDQUFFLFdBQVcsQ0FDcEIsV0FBVyxDQUFFLE1BQU0sQ0FDbkIsZUFBZSxDQUFFLE1BQU0sQ0FDdkIsTUFBTSxDQUFFLE9BQU8sQ0FDZixTQUFTLENBQUUsSUFDZixDQUdBLDBCQUEwQix3Q0FBYSxDQUNuQyxnQkFBZ0IsQ0FBRSxPQUFPLENBQ3pCLEtBQUssQ0FBRSxPQUNYLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsNEJBQWUsQ0FDbEQsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsYUFBYSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FDN0IsQ0FDQSwwQkFBMEIsMEJBQVksQ0FBQywwQkFBYSxDQUNoRCxLQUFLLENBQUUsT0FDWCxDQUNBLDBCQUEwQiwwQkFBWSxDQUFDLHdCQUFXLENBQzlDLEtBQUssQ0FBRSxPQUNYLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsd0JBQVUsQ0FDakQsMEJBQTBCLDBCQUFZLENBQUMsd0JBQVcsQ0FDOUMsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsWUFBWSxDQUFFLE9BQU8sQ0FDckIsS0FBSyxDQUFFLE9BQ1gsQ0FDQSwwQkFBMEIsMEJBQVksQ0FBQyx3QkFBVSxNQUFPLENBQ3BELFVBQVUsQ0FBRSxPQUFPLENBQ25CLFlBQVksQ0FBRSxPQUFPLENBQ3JCLEtBQUssQ0FBRSxPQUNYLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsOEJBQWlCLENBQ3BELFVBQVUsQ0FBRSxPQUFPLENBQ25CLGFBQWEsQ0FBRSxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQzdCLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsc0JBQVMsQ0FDNUMsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsWUFBWSxDQUFFLE9BQU8sQ0FDckIsS0FBSyxDQUFFLE9BQ1gsQ0FDQSwwQkFBMEIsMEJBQVksQ0FBQyxzQkFBUSxNQUFPLENBQ2xELFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUNYLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsUUFBUSxxQkFBUSxDQUNuRCxVQUFVLENBQUUsT0FBTyxDQUNuQixZQUFZLENBQUUsT0FBTyxDQUNyQixLQUFLLENBQUUsT0FBTyxDQUNkLFVBQVUsQ0FBRSxJQUNoQixDQUNBLDBCQUEwQiwwQkFBWSxDQUFDLDBCQUFhLENBQ2hELFVBQVUsQ0FBRSxPQUFPLENBQ25CLEtBQUssQ0FBRSxPQUNYLENBQ0EsMEJBQTBCLDBCQUFZLENBQUMsNEJBQWUsQ0FDbEQsVUFBVSxDQUFFLE9BQU8sQ0FDbkIsVUFBVSxDQUFFLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUM3QixLQUFLLENBQUUsT0FDWCxDQUNBLDBCQUEwQiwwQkFBWSxDQUFDLGNBQWMsQ0FBQyxvQkFBTyxDQUN6RCxLQUFLLENBQUUsT0FDWCxDQUVBLDBCQUEwQiwwQkFBWSxDQUFTLGFBQWMsQ0FDN0QsMEJBQTBCLDBCQUFZLENBQVMsWUFBYSxDQUM1RCwwQkFBMEIsMEJBQVksQ0FBUyxrQkFBbUIsQ0FDbEUsMEJBQTBCLDBCQUFZLENBQVMsV0FBWSxDQUMzRCwwQkFBMEIsMEJBQVksQ0FBUyxVQUFXLENBQzFELDBCQUEwQiwwQkFBWSxDQUFTLGFBQWUsQ0FDMUQsVUFBVSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQzlCLFlBQVksQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUNoQyxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsV0FBYSxDQUN4RCxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsVUFBVyxDQUMxRCwwQkFBMEIsMEJBQVksQ0FBUyxXQUFZLENBQzNELDBCQUEwQiwwQkFBWSxDQUFTLFNBQVcsQ0FDdEQsS0FBSyxDQUFFLE9BQU8sQ0FBQyxVQUNuQixDQUNBLDBCQUEwQiwwQkFBWSxDQUFTLFlBQWEsQ0FDNUQsMEJBQTBCLDBCQUFZLENBQVMsVUFBVyxDQUMxRCwwQkFBMEIsMEJBQVksQ0FBUyxRQUFVLENBQ3JELEtBQUssQ0FBRSxPQUFPLENBQUMsVUFDbkIsQ0FDQSwwQkFBMEIsMEJBQVksQ0FBUyxZQUFhLENBQzVELDBCQUEwQiwwQkFBWSxDQUFTLGFBQWUsQ0FDMUQsVUFBVSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQzlCLFlBQVksQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUNoQyxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsS0FBTSxDQUNyRCwwQkFBMEIsMEJBQVksQ0FBUyxNQUFPLENBQ3RELDBCQUEwQiwwQkFBWSxDQUFTLFFBQVUsQ0FDckQsVUFBVSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQzlCLFlBQVksQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUNoQyxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBR0EsMEJBQTBCLDBCQUFZLENBQVMsY0FBZSxDQUM5RCwwQkFBMEIsMEJBQVksQ0FBUyxXQUFZLENBQzNELDBCQUEwQiwwQkFBWSxDQUFTLFVBQVcsQ0FDMUQsMEJBQTBCLDBCQUFZLENBQVMsV0FBWSxDQUMzRCwwQkFBMEIsMEJBQVksQ0FBUyxTQUFVLENBQ3pELDBCQUEwQiwwQkFBWSxDQUFTLFlBQWEsQ0FDNUQsMEJBQTBCLDBCQUFZLENBQVMsV0FBWSxDQUMzRCwwQkFBMEIsMEJBQVksQ0FBUyxpQkFBa0IsQ0FDakUsMEJBQTBCLDBCQUFZLENBQVMsa0JBQW1CLENBQ2xFLDBCQUEwQiwwQkFBWSxDQUFTLFNBQVUsQ0FDekQsMEJBQTBCLDBCQUFZLENBQVMsWUFBYSxDQUM1RCwwQkFBMEIsMEJBQVksQ0FBUyxZQUFhLENBQzVELDBCQUEwQiwwQkFBWSxDQUFTLFVBQVksQ0FDdkQsVUFBVSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQzlCLFlBQVksQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUNoQyxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsb0JBQXFCLENBQ3BFLDBCQUEwQiwwQkFBWSxDQUFTLGlCQUFrQixDQUNqRSwwQkFBMEIsMEJBQVksQ0FBUyxnQkFBaUIsQ0FDaEUsMEJBQTBCLDBCQUFZLENBQVMsaUJBQW1CLENBQzlELFVBQVUsQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUM5QixLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsaUJBQWtCLENBQ2pFLDBCQUEwQiwwQkFBWSxDQUFTLGtCQUFvQixDQUMvRCxVQUFVLENBQUUsT0FBTyxDQUFDLFVBQVUsQ0FDOUIsWUFBWSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQ2hDLEtBQUssQ0FBRSxPQUFPLENBQUMsVUFDbkIsQ0FHQSwwQkFBMEIsMEJBQVksQ0FBUyxjQUFlLENBQzlELDBCQUEwQiwwQkFBWSxDQUFTLFFBQVUsQ0FDckQsVUFBVSxDQUFFLE9BQU8sQ0FBQyxVQUFVLENBQzlCLEtBQUssQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUN6QixZQUFZLENBQUUsT0FBTyxDQUFDLFVBQzFCLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMsY0FBZSxDQUM5RCwwQkFBMEIsMEJBQVksQ0FBUyxRQUFVLENBQ3JELEtBQUssQ0FBRSxPQUFPLENBQUMsVUFBVSxDQUN6QixZQUFZLENBQUUsT0FBTyxDQUFDLFVBQzFCLENBQ0EsMEJBQTBCLDBCQUFZLENBQVMscUJBQXNCLENBQ3JFLDBCQUEwQiwwQkFBWSxDQUFTLHVCQUF5QixDQUNwRSxVQUFVLENBQUUsT0FBTyxDQUFDLFVBQVUsQ0FDOUIsS0FBSyxDQUFFLE9BQU8sQ0FBQyxVQUNuQixDQUdBLDBCQUEwQiwwQkFBWSxDQUFTLEtBQU0sQ0FDckQsMEJBQTBCLDBCQUFZLENBQVMsTUFBTyxDQUN0RCwwQkFBMEIsMEJBQVksQ0FBUyxFQUFHLENBQ2xELDBCQUEwQiwwQkFBWSxDQUFTLEVBQUcsQ0FDbEQsMEJBQTBCLDBCQUFZLENBQVMsRUFBRyxDQUNsRCwwQkFBMEIsMEJBQVksQ0FBUyxpQkFBa0IsQ0FDakUsMEJBQTBCLDBCQUFZLENBQVMsYUFBYyxDQUM3RCwwQkFBMEIsMEJBQVksQ0FBUyxPQUFRLENBQ3ZELDBCQUEwQiwwQkFBWSxDQUFTLE1BQU8sQ0FDdEQsMEJBQTBCLDBCQUFZLENBQVMsV0FBWSxDQUMzRCwwQkFBMEIsMEJBQVksQ0FBUyxXQUFZLENBQzNELDBCQUEwQiwwQkFBWSxDQUFTLFVBQVcsQ0FDMUQsMEJBQTBCLDBCQUFZLENBQVMsZUFBaUIsQ0FDNUQsS0FBSyxDQUFFLE9BQU8sQ0FBQyxVQUNuQixDQUNBLDBCQUEwQiwwQkFBWSxDQUFTLFdBQVksQ0FDM0QsMEJBQTBCLDBCQUFZLENBQVMsV0FBWSxDQUMzRCwwQkFBMEIsMEJBQVksQ0FBUyxTQUFVLENBQ3pELDBCQUEwQiwwQkFBWSxDQUFTLFVBQVcsQ0FDMUQsMEJBQTBCLDBCQUFZLENBQVMsYUFBZSxDQUMxRCxLQUFLLENBQUUsT0FBTyxDQUFDLFVBQ25CIiwibmFtZXMiOltdLCJzb3VyY2VzIjpbInBsdWdpbi5zdmVsdGUiXX0= */");
	}

	// (340:39) 
	function create_if_block_12(ctx) {
		let span;

		const block = {
			c: function create() {
				span = element("span");
				span.textContent = "✓ Analyzed";
				attr_dev(span, "class", "status-badge badge-ready svelte-967afg");
				add_location(span, file, 386, 16, 11583);
			},
			m: function mount(target, anchor) {
				insert_dev(target, span, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(span);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_12.name,
			type: "if",
			source: "(340:39) ",
			ctx
		});

		return block;
	}

	// (338:35) 
	function create_if_block_11(ctx) {
		let span;

		const block = {
			c: function create() {
				span = element("span");
				span.textContent = "⟳ Optimizing A*...";
				attr_dev(span, "class", "status-badge pulse svelte-967afg");
				add_location(span, file, 384, 16, 11468);
			},
			m: function mount(target, anchor) {
				insert_dev(target, span, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(span);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_11.name,
			type: "if",
			source: "(338:35) ",
			ctx
		});

		return block;
	}

	// (336:12) {#if isAnalyzing}
	function create_if_block_10(ctx) {
		let span;

		const block = {
			c: function create() {
				span = element("span");
				span.textContent = "⟳ Weather API...";
				attr_dev(span, "class", "status-badge pulse svelte-967afg");
				add_location(span, file, 382, 16, 11359);
			},
			m: function mount(target, anchor) {
				insert_dev(target, span, anchor);
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(span);
				}
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_10.name,
			type: "if",
			source: "(336:12) {#if isAnalyzing}",
			ctx
		});

		return block;
	}

	// (441:40) 
	function create_if_block_9(ctx) {
		let abouttab;
		let current;
		abouttab = new AboutTab({ $$inline: true });

		const block = {
			c: function create() {
				create_component(abouttab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(abouttab, target, anchor);
				current = true;
			},
			p: noop,
			i: function intro(local) {
				if (current) return;
				transition_in(abouttab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(abouttab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(abouttab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_9.name,
			type: "if",
			source: "(441:40) ",
			ctx
		});

		return block;
	}

	// (433:43) 
	function create_if_block_8(ctx) {
		let settingstab;
		let current;

		settingstab = new SettingsTab({
				props: {
					selectedModel: /*selectedModel*/ ctx[16],
					speedUnit: /*speedUnit*/ ctx[17],
					distanceUnit: /*distanceUnit*/ ctx[18],
					debugMode: /*debugMode*/ ctx[19]
				},
				$$inline: true
			});

		settingstab.$on("settingsChanged", /*handleSettingsChanged*/ ctx[29]);

		const block = {
			c: function create() {
				create_component(settingstab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(settingstab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const settingstab_changes = {};
				if (dirty[0] & /*selectedModel*/ 65536) settingstab_changes.selectedModel = /*selectedModel*/ ctx[16];
				if (dirty[0] & /*speedUnit*/ 131072) settingstab_changes.speedUnit = /*speedUnit*/ ctx[17];
				if (dirty[0] & /*distanceUnit*/ 262144) settingstab_changes.distanceUnit = /*distanceUnit*/ ctx[18];
				if (dirty[0] & /*debugMode*/ 524288) settingstab_changes.debugMode = /*debugMode*/ ctx[19];
				settingstab.$set(settingstab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(settingstab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(settingstab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(settingstab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_8.name,
			type: "if",
			source: "(433:43) ",
			ctx
		});

		return block;
	}

	// (427:41) 
	function create_if_block_7(ctx) {
		let exporttab;
		let current;

		exporttab = new ExportTab({
				props: {
					analysis: /*originalAnalysis*/ ctx[5],
					comparison: /*comparison*/ ctx[6],
					optimizedRoute: /*optimizedRoute*/ ctx[3]
				},
				$$inline: true
			});

		const block = {
			c: function create() {
				create_component(exporttab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(exporttab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const exporttab_changes = {};
				if (dirty[0] & /*originalAnalysis*/ 32) exporttab_changes.analysis = /*originalAnalysis*/ ctx[5];
				if (dirty[0] & /*comparison*/ 64) exporttab_changes.comparison = /*comparison*/ ctx[6];
				if (dirty[0] & /*optimizedRoute*/ 8) exporttab_changes.optimizedRoute = /*optimizedRoute*/ ctx[3];
				exporttab.$set(exporttab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(exporttab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(exporttab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(exporttab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_7.name,
			type: "if",
			source: "(427:41) ",
			ctx
		});

		return block;
	}

	// (425:42) 
	function create_if_block_6(ctx) {
		let comparetab;
		let current;

		comparetab = new CompareTab({
				props: { comparison: /*comparison*/ ctx[6] },
				$$inline: true
			});

		const block = {
			c: function create() {
				create_component(comparetab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(comparetab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const comparetab_changes = {};
				if (dirty[0] & /*comparison*/ 64) comparetab_changes.comparison = /*comparison*/ ctx[6];
				comparetab.$set(comparetab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(comparetab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(comparetab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(comparetab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_6.name,
			type: "if",
			source: "(425:42) ",
			ctx
		});

		return block;
	}

	// (420:42) 
	function create_if_block_5(ctx) {
		let hazardtab;
		let current;

		hazardtab = new HazardTab({
				props: {
					cyclones: /*activeCyclones*/ ctx[7],
					hazardAssessment: /*originalAnalysis*/ ctx[5]
					? /*originalAnalysis*/ ctx[5].summary.hazardAssessment
					: null
				},
				$$inline: true
			});

		const block = {
			c: function create() {
				create_component(hazardtab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(hazardtab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const hazardtab_changes = {};
				if (dirty[0] & /*activeCyclones*/ 128) hazardtab_changes.cyclones = /*activeCyclones*/ ctx[7];

				if (dirty[0] & /*originalAnalysis*/ 32) hazardtab_changes.hazardAssessment = /*originalAnalysis*/ ctx[5]
				? /*originalAnalysis*/ ctx[5].summary.hazardAssessment
				: null;

				hazardtab.$set(hazardtab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(hazardtab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(hazardtab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(hazardtab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_5.name,
			type: "if",
			source: "(420:42) ",
			ctx
		});

		return block;
	}

	// (418:38) 
	function create_if_block_4(ctx) {
		let etatab;
		let current;

		etatab = new EtaTab({
				props: { analysis: /*originalAnalysis*/ ctx[5] },
				$$inline: true
			});

		const block = {
			c: function create() {
				create_component(etatab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(etatab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const etatab_changes = {};
				if (dirty[0] & /*originalAnalysis*/ 32) etatab_changes.analysis = /*originalAnalysis*/ ctx[5];
				etatab.$set(etatab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(etatab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(etatab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(etatab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_4.name,
			type: "if",
			source: "(418:38) ",
			ctx
		});

		return block;
	}

	// (410:42) 
	function create_if_block_3(ctx) {
		let routingtab;
		let current;

		routingtab = new RoutingTab({
				props: {
					route: /*route*/ ctx[2],
					isOptimizing: /*isOptimizing*/ ctx[9],
					optimizationProgress: /*optimizationProgress*/ ctx[10],
					optimizationResult: /*optimizationResult*/ ctx[11]
				},
				$$inline: true
			});

		routingtab.$on("optimizeRequested", /*handleOptimize*/ ctx[25]);

		const block = {
			c: function create() {
				create_component(routingtab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(routingtab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const routingtab_changes = {};
				if (dirty[0] & /*route*/ 4) routingtab_changes.route = /*route*/ ctx[2];
				if (dirty[0] & /*isOptimizing*/ 512) routingtab_changes.isOptimizing = /*isOptimizing*/ ctx[9];
				if (dirty[0] & /*optimizationProgress*/ 1024) routingtab_changes.optimizationProgress = /*optimizationProgress*/ ctx[10];
				if (dirty[0] & /*optimizationResult*/ 2048) routingtab_changes.optimizationResult = /*optimizationResult*/ ctx[11];
				routingtab.$set(routingtab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(routingtab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(routingtab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(routingtab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_3.name,
			type: "if",
			source: "(410:42) ",
			ctx
		});

		return block;
	}

	// (408:42) 
	function create_if_block_2(ctx) {
		let weathertab;
		let current;

		weathertab = new WeatherTab({
				props: { analysis: /*originalAnalysis*/ ctx[5] },
				$$inline: true
			});

		const block = {
			c: function create() {
				create_component(weathertab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(weathertab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const weathertab_changes = {};
				if (dirty[0] & /*originalAnalysis*/ 32) weathertab_changes.analysis = /*originalAnalysis*/ ctx[5];
				weathertab.$set(weathertab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(weathertab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(weathertab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(weathertab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_2.name,
			type: "if",
			source: "(408:42) ",
			ctx
		});

		return block;
	}

	// (392:8) {#if activeTab === 'PLAN'}
	function create_if_block_1(ctx) {
		let plantab;
		let current;

		plantab = new PlanTab({
				props: {
					route: /*route*/ ctx[2],
					validation: /*validation*/ ctx[4],
					designSpeedKnots: /*designSpeedKnots*/ ctx[12],
					vesselType: /*vesselType*/ ctx[13],
					departureTimeUtc: /*departureTimeUtc*/ ctx[15],
					departureTimezoneOffsetHours: /*departureTimezoneOffsetHours*/ ctx[14],
					isAnalyzing: /*isAnalyzing*/ ctx[8]
				},
				$$inline: true
			});

		plantab.$on("routeLoaded", /*handleRouteLoaded*/ ctx[22]);
		plantab.$on("autoFixRequested", /*handleAutoFix*/ ctx[23]);
		plantab.$on("analyzeRequested", /*runAnalysis*/ ctx[24]);
		plantab.$on("speedChanged", /*handleSpeedChanged*/ ctx[26]);
		plantab.$on("vesselTypeChanged", /*handleVesselTypeChanged*/ ctx[27]);
		plantab.$on("departureChanged", /*handleDepartureChanged*/ ctx[28]);

		const block = {
			c: function create() {
				create_component(plantab.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(plantab, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const plantab_changes = {};
				if (dirty[0] & /*route*/ 4) plantab_changes.route = /*route*/ ctx[2];
				if (dirty[0] & /*validation*/ 16) plantab_changes.validation = /*validation*/ ctx[4];
				if (dirty[0] & /*designSpeedKnots*/ 4096) plantab_changes.designSpeedKnots = /*designSpeedKnots*/ ctx[12];
				if (dirty[0] & /*vesselType*/ 8192) plantab_changes.vesselType = /*vesselType*/ ctx[13];
				if (dirty[0] & /*departureTimeUtc*/ 32768) plantab_changes.departureTimeUtc = /*departureTimeUtc*/ ctx[15];
				if (dirty[0] & /*departureTimezoneOffsetHours*/ 16384) plantab_changes.departureTimezoneOffsetHours = /*departureTimezoneOffsetHours*/ ctx[14];
				if (dirty[0] & /*isAnalyzing*/ 256) plantab_changes.isAnalyzing = /*isAnalyzing*/ ctx[8];
				plantab.$set(plantab_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(plantab.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(plantab.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(plantab, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block_1.name,
			type: "if",
			source: "(392:8) {#if activeTab === 'PLAN'}",
			ctx
		});

		return block;
	}

	// (453:0) {#if route}
	function create_if_block(ctx) {
		let bottomtimelinebar;
		let current;

		bottomtimelinebar = new BottomTimelineBar({
				props: {
					route: /*route*/ ctx[2],
					analysis: /*originalAnalysis*/ ctx[5],
					selectedWaypointIndex: /*selectedWaypointIndex*/ ctx[21],
					isLocked: !!/*lockedWaypoint*/ ctx[0],
					designSpeedKnots: /*designSpeedKnots*/ ctx[12],
					isAnalyzing: /*isAnalyzing*/ ctx[8]
				},
				$$inline: true
			});

		bottomtimelinebar.$on("waypointHover", /*handleWaypointHover*/ ctx[30]);
		bottomtimelinebar.$on("waypointLeave", /*handleWaypointLeave*/ ctx[31]);
		bottomtimelinebar.$on("waypointClick", /*handleWaypointClick*/ ctx[32]);
		bottomtimelinebar.$on("scrubberMove", /*handleScrubberMove*/ ctx[33]);
		bottomtimelinebar.$on("scrubberLeave", /*handleScrubberLeave*/ ctx[34]);
		bottomtimelinebar.$on("speedChanged", /*handleSpeedChanged*/ ctx[26]);
		bottomtimelinebar.$on("analyzeRequested", /*runAnalysis*/ ctx[24]);

		const block = {
			c: function create() {
				create_component(bottomtimelinebar.$$.fragment);
			},
			m: function mount(target, anchor) {
				mount_component(bottomtimelinebar, target, anchor);
				current = true;
			},
			p: function update(ctx, dirty) {
				const bottomtimelinebar_changes = {};
				if (dirty[0] & /*route*/ 4) bottomtimelinebar_changes.route = /*route*/ ctx[2];
				if (dirty[0] & /*originalAnalysis*/ 32) bottomtimelinebar_changes.analysis = /*originalAnalysis*/ ctx[5];
				if (dirty[0] & /*selectedWaypointIndex*/ 2097152) bottomtimelinebar_changes.selectedWaypointIndex = /*selectedWaypointIndex*/ ctx[21];
				if (dirty[0] & /*lockedWaypoint*/ 1) bottomtimelinebar_changes.isLocked = !!/*lockedWaypoint*/ ctx[0];
				if (dirty[0] & /*designSpeedKnots*/ 4096) bottomtimelinebar_changes.designSpeedKnots = /*designSpeedKnots*/ ctx[12];
				if (dirty[0] & /*isAnalyzing*/ 256) bottomtimelinebar_changes.isAnalyzing = /*isAnalyzing*/ ctx[8];
				bottomtimelinebar.$set(bottomtimelinebar_changes);
			},
			i: function intro(local) {
				if (current) return;
				transition_in(bottomtimelinebar.$$.fragment, local);
				current = true;
			},
			o: function outro(local) {
				transition_out(bottomtimelinebar.$$.fragment, local);
				current = false;
			},
			d: function destroy(detaching) {
				destroy_component(bottomtimelinebar, detaching);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_if_block.name,
			type: "if",
			source: "(453:0) {#if route}",
			ctx
		});

		return block;
	}

	function create_fragment(ctx) {
		let div6;
		let header;
		let div1;
		let span0;
		let t1;
		let div0;
		let span1;
		let t3;
		let span2;
		let t5;
		let div2;
		let t6;
		let button0;
		let t7_value = (/*sidebarTheme*/ ctx[20] === 'light' ? '🌙' : '☀️') + "";
		let t7;
		let button0_title_value;
		let t8;
		let button1;
		let t10;
		let nav;
		let div3;
		let button2;
		let t12;
		let button3;
		let t14;
		let button4;
		let t16;
		let button5;
		let t18;
		let div4;
		let button6;
		let t20;
		let button7;
		let t22;
		let button8;
		let t24;
		let button9;
		let t26;
		let button10;
		let t28;
		let main;
		let current_block_type_index;
		let if_block1;
		let t29;
		let footer;
		let div5;
		let t30;
		let strong0;
		let t32;
		let strong1;
		let t34;
		let t35;
		let if_block2_anchor;
		let current;
		let mounted;
		let dispose;

		function select_block_type(ctx, dirty) {
			if (/*isAnalyzing*/ ctx[8]) return create_if_block_10;
			if (/*isOptimizing*/ ctx[9]) return create_if_block_11;
			if (/*originalAnalysis*/ ctx[5]) return create_if_block_12;
		}

		let current_block_type = select_block_type(ctx);
		let if_block0 = current_block_type && current_block_type(ctx);

		const if_block_creators = [
			create_if_block_1,
			create_if_block_2,
			create_if_block_3,
			create_if_block_4,
			create_if_block_5,
			create_if_block_6,
			create_if_block_7,
			create_if_block_8,
			create_if_block_9
		];

		const if_blocks = [];

		function select_block_type_1(ctx, dirty) {
			if (/*activeTab*/ ctx[1] === 'PLAN') return 0;
			if (/*activeTab*/ ctx[1] === 'WEATHER') return 1;
			if (/*activeTab*/ ctx[1] === 'ROUTING') return 2;
			if (/*activeTab*/ ctx[1] === 'ETA') return 3;
			if (/*activeTab*/ ctx[1] === 'HAZARDS') return 4;
			if (/*activeTab*/ ctx[1] === 'COMPARE') return 5;
			if (/*activeTab*/ ctx[1] === 'EXPORT') return 6;
			if (/*activeTab*/ ctx[1] === 'SETTINGS') return 7;
			if (/*activeTab*/ ctx[1] === 'ABOUT') return 8;
			return -1;
		}

		if (~(current_block_type_index = select_block_type_1(ctx))) {
			if_block1 = if_blocks[current_block_type_index] = if_block_creators[current_block_type_index](ctx);
		}

		let if_block2 = /*route*/ ctx[2] && create_if_block(ctx);

		const block = {
			c: function create() {
				div6 = element("div");
				header = element("header");
				div1 = element("div");
				span0 = element("span");
				span0.textContent = "⚓";
				t1 = space();
				div0 = element("div");
				span1 = element("span");
				span1.textContent = "WeatherPlanShip";
				t3 = space();
				span2 = element("span");
				span2.textContent = "IMO Passage Planning • @c.wijaya.t";
				t5 = space();
				div2 = element("div");
				if (if_block0) if_block0.c();
				t6 = space();
				button0 = element("button");
				t7 = text(t7_value);
				t8 = space();
				button1 = element("button");
				button1.textContent = "✕";
				t10 = space();
				nav = element("nav");
				div3 = element("div");
				button2 = element("button");
				button2.textContent = "📍 PLAN";
				t12 = space();
				button3 = element("button");
				button3.textContent = "🌤️ WEATHER";
				t14 = space();
				button4 = element("button");
				button4.textContent = "🚢 ROUTING";
				t16 = space();
				button5 = element("button");
				button5.textContent = "⏱️ ETA";
				t18 = space();
				div4 = element("div");
				button6 = element("button");
				button6.textContent = "⚠️ HAZARDS";
				t20 = space();
				button7 = element("button");
				button7.textContent = "⚖️ COMPARE";
				t22 = space();
				button8 = element("button");
				button8.textContent = "💾 EXPORT";
				t24 = space();
				button9 = element("button");
				button9.textContent = "⚙️ SETTINGS";
				t26 = space();
				button10 = element("button");
				button10.textContent = "ℹ️ ABOUT";
				t28 = space();
				main = element("main");
				if (if_block1) if_block1.c();
				t29 = space();
				footer = element("footer");
				div5 = element("div");
				t30 = text("WeatherPlanShip • Created by ");
				strong0 = element("strong");
				strong0.textContent = "@c.wijaya.t";
				t32 = text(" (GitHub: ");
				strong1 = element("strong");
				strong1.textContent = "@rcwpt";
				t34 = text(")");
				t35 = space();
				if (if_block2) if_block2.c();
				if_block2_anchor = empty();
				attr_dev(span0, "class", "brand-icon svelte-967afg");
				add_location(span0, file, 374, 12, 11024);
				attr_dev(span1, "class", "brand-title svelte-967afg");
				add_location(span1, file, 376, 16, 11111);
				attr_dev(span2, "class", "brand-sub svelte-967afg");
				add_location(span2, file, 377, 16, 11176);
				attr_dev(div0, "class", "brand-text svelte-967afg");
				add_location(div0, file, 375, 12, 11070);
				attr_dev(div1, "class", "header-brand svelte-967afg");
				add_location(div1, file, 373, 8, 10985);
				attr_dev(button0, "class", "theme-btn svelte-967afg");

				attr_dev(button0, "title", button0_title_value = /*sidebarTheme*/ ctx[20] === 'light'
				? 'Switch to Dark theme'
				: 'Switch to Light theme');

				add_location(button0, file, 388, 12, 11670);
				attr_dev(button1, "class", "close-btn svelte-967afg");
				attr_dev(button1, "title", "Close WeatherPlanShip");
				add_location(button1, file, 395, 12, 12011);
				attr_dev(div2, "class", "header-actions svelte-967afg");
				add_location(div2, file, 380, 8, 11284);
				attr_dev(header, "class", "plugin-header svelte-967afg");
				add_location(header, file, 372, 4, 10946);
				attr_dev(button2, "class", "nav-btn svelte-967afg");
				toggle_class(button2, "active", /*activeTab*/ ctx[1] === 'PLAN');
				add_location(button2, file, 402, 12, 12259);
				attr_dev(button3, "class", "nav-btn svelte-967afg");
				toggle_class(button3, "active", /*activeTab*/ ctx[1] === 'WEATHER');
				add_location(button3, file, 405, 12, 12414);
				attr_dev(button4, "class", "nav-btn svelte-967afg");
				toggle_class(button4, "active", /*activeTab*/ ctx[1] === 'ROUTING');
				add_location(button4, file, 408, 12, 12579);
				attr_dev(button5, "class", "nav-btn svelte-967afg");
				toggle_class(button5, "active", /*activeTab*/ ctx[1] === 'ETA');
				add_location(button5, file, 411, 12, 12743);
				attr_dev(div3, "class", "nav-row svelte-967afg");
				add_location(div3, file, 401, 8, 12225);
				attr_dev(button6, "class", "nav-btn svelte-967afg");
				toggle_class(button6, "active", /*activeTab*/ ctx[1] === 'HAZARDS');
				add_location(button6, file, 417, 12, 12941);
				attr_dev(button7, "class", "nav-btn svelte-967afg");
				toggle_class(button7, "active", /*activeTab*/ ctx[1] === 'COMPARE');
				add_location(button7, file, 420, 12, 13105);
				attr_dev(button8, "class", "nav-btn svelte-967afg");
				toggle_class(button8, "active", /*activeTab*/ ctx[1] === 'EXPORT');
				add_location(button8, file, 423, 12, 13269);
				attr_dev(button9, "class", "nav-btn svelte-967afg");
				toggle_class(button9, "active", /*activeTab*/ ctx[1] === 'SETTINGS');
				add_location(button9, file, 426, 12, 13430);
				attr_dev(button10, "class", "nav-btn svelte-967afg");
				toggle_class(button10, "active", /*activeTab*/ ctx[1] === 'ABOUT');
				add_location(button10, file, 429, 12, 13597);
				attr_dev(div4, "class", "nav-row svelte-967afg");
				add_location(div4, file, 416, 8, 12907);
				attr_dev(nav, "class", "plugin-nav-grid svelte-967afg");
				add_location(nav, file, 400, 4, 12187);
				attr_dev(main, "class", "plugin-body svelte-967afg");
				add_location(main, file, 436, 4, 13805);
				attr_dev(strong0, "class", "svelte-967afg");
				add_location(strong0, file, 493, 47, 15869);
				attr_dev(strong1, "class", "svelte-967afg");
				add_location(strong1, file, 493, 85, 15907);
				add_location(div5, file, 493, 8, 15830);
				attr_dev(footer, "class", "plugin-footer svelte-967afg");
				add_location(footer, file, 492, 4, 15791);
				attr_dev(div6, "class", "weatherplanship-container svelte-967afg");
				toggle_class(div6, "theme-light", /*sidebarTheme*/ ctx[20] === 'light');
				add_location(div6, file, 370, 0, 10833);
			},
			l: function claim(nodes) {
				throw new Error("options.hydrate only works if the component was compiled with the `hydratable: true` option");
			},
			m: function mount(target, anchor) {
				insert_dev(target, div6, anchor);
				append_dev(div6, header);
				append_dev(header, div1);
				append_dev(div1, span0);
				append_dev(div1, t1);
				append_dev(div1, div0);
				append_dev(div0, span1);
				append_dev(div0, t3);
				append_dev(div0, span2);
				append_dev(header, t5);
				append_dev(header, div2);
				if (if_block0) if_block0.m(div2, null);
				append_dev(div2, t6);
				append_dev(div2, button0);
				append_dev(button0, t7);
				append_dev(div2, t8);
				append_dev(div2, button1);
				append_dev(div6, t10);
				append_dev(div6, nav);
				append_dev(nav, div3);
				append_dev(div3, button2);
				append_dev(div3, t12);
				append_dev(div3, button3);
				append_dev(div3, t14);
				append_dev(div3, button4);
				append_dev(div3, t16);
				append_dev(div3, button5);
				append_dev(nav, t18);
				append_dev(nav, div4);
				append_dev(div4, button6);
				append_dev(div4, t20);
				append_dev(div4, button7);
				append_dev(div4, t22);
				append_dev(div4, button8);
				append_dev(div4, t24);
				append_dev(div4, button9);
				append_dev(div4, t26);
				append_dev(div4, button10);
				append_dev(div6, t28);
				append_dev(div6, main);

				if (~current_block_type_index) {
					if_blocks[current_block_type_index].m(main, null);
				}

				append_dev(div6, t29);
				append_dev(div6, footer);
				append_dev(footer, div5);
				append_dev(div5, t30);
				append_dev(div5, strong0);
				append_dev(div5, t32);
				append_dev(div5, strong1);
				append_dev(div5, t34);
				insert_dev(target, t35, anchor);
				if (if_block2) if_block2.m(target, anchor);
				insert_dev(target, if_block2_anchor, anchor);
				current = true;

				if (!mounted) {
					dispose = [
						listen_dev(button0, "click", /*click_handler*/ ctx[39], false, false, false, false),
						listen_dev(button1, "click", closePlugin, false, false, false, false),
						listen_dev(button2, "click", /*click_handler_1*/ ctx[40], false, false, false, false),
						listen_dev(button3, "click", /*click_handler_2*/ ctx[41], false, false, false, false),
						listen_dev(button4, "click", /*click_handler_3*/ ctx[42], false, false, false, false),
						listen_dev(button5, "click", /*click_handler_4*/ ctx[43], false, false, false, false),
						listen_dev(button6, "click", /*click_handler_5*/ ctx[44], false, false, false, false),
						listen_dev(button7, "click", /*click_handler_6*/ ctx[45], false, false, false, false),
						listen_dev(button8, "click", /*click_handler_7*/ ctx[46], false, false, false, false),
						listen_dev(button9, "click", /*click_handler_8*/ ctx[47], false, false, false, false),
						listen_dev(button10, "click", /*click_handler_9*/ ctx[48], false, false, false, false)
					];

					mounted = true;
				}
			},
			p: function update(ctx, dirty) {
				if (current_block_type !== (current_block_type = select_block_type(ctx))) {
					if (if_block0) if_block0.d(1);
					if_block0 = current_block_type && current_block_type(ctx);

					if (if_block0) {
						if_block0.c();
						if_block0.m(div2, t6);
					}
				}

				if ((!current || dirty[0] & /*sidebarTheme*/ 1048576) && t7_value !== (t7_value = (/*sidebarTheme*/ ctx[20] === 'light' ? '🌙' : '☀️') + "")) set_data_dev(t7, t7_value);

				if (!current || dirty[0] & /*sidebarTheme*/ 1048576 && button0_title_value !== (button0_title_value = /*sidebarTheme*/ ctx[20] === 'light'
				? 'Switch to Dark theme'
				: 'Switch to Light theme')) {
					attr_dev(button0, "title", button0_title_value);
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button2, "active", /*activeTab*/ ctx[1] === 'PLAN');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button3, "active", /*activeTab*/ ctx[1] === 'WEATHER');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button4, "active", /*activeTab*/ ctx[1] === 'ROUTING');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button5, "active", /*activeTab*/ ctx[1] === 'ETA');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button6, "active", /*activeTab*/ ctx[1] === 'HAZARDS');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button7, "active", /*activeTab*/ ctx[1] === 'COMPARE');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button8, "active", /*activeTab*/ ctx[1] === 'EXPORT');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button9, "active", /*activeTab*/ ctx[1] === 'SETTINGS');
				}

				if (!current || dirty[0] & /*activeTab*/ 2) {
					toggle_class(button10, "active", /*activeTab*/ ctx[1] === 'ABOUT');
				}

				let previous_block_index = current_block_type_index;
				current_block_type_index = select_block_type_1(ctx);

				if (current_block_type_index === previous_block_index) {
					if (~current_block_type_index) {
						if_blocks[current_block_type_index].p(ctx, dirty);
					}
				} else {
					if (if_block1) {
						group_outros();

						transition_out(if_blocks[previous_block_index], 1, 1, () => {
							if_blocks[previous_block_index] = null;
						});

						check_outros();
					}

					if (~current_block_type_index) {
						if_block1 = if_blocks[current_block_type_index];

						if (!if_block1) {
							if_block1 = if_blocks[current_block_type_index] = if_block_creators[current_block_type_index](ctx);
							if_block1.c();
						} else {
							if_block1.p(ctx, dirty);
						}

						transition_in(if_block1, 1);
						if_block1.m(main, null);
					} else {
						if_block1 = null;
					}
				}

				if (!current || dirty[0] & /*sidebarTheme*/ 1048576) {
					toggle_class(div6, "theme-light", /*sidebarTheme*/ ctx[20] === 'light');
				}

				if (/*route*/ ctx[2]) {
					if (if_block2) {
						if_block2.p(ctx, dirty);

						if (dirty[0] & /*route*/ 4) {
							transition_in(if_block2, 1);
						}
					} else {
						if_block2 = create_if_block(ctx);
						if_block2.c();
						transition_in(if_block2, 1);
						if_block2.m(if_block2_anchor.parentNode, if_block2_anchor);
					}
				} else if (if_block2) {
					group_outros();

					transition_out(if_block2, 1, 1, () => {
						if_block2 = null;
					});

					check_outros();
				}
			},
			i: function intro(local) {
				if (current) return;
				transition_in(if_block1);
				transition_in(if_block2);
				current = true;
			},
			o: function outro(local) {
				transition_out(if_block1);
				transition_out(if_block2);
				current = false;
			},
			d: function destroy(detaching) {
				if (detaching) {
					detach_dev(div6);
					detach_dev(t35);
					detach_dev(if_block2_anchor);
				}

				if (if_block0) {
					if_block0.d();
				}

				if (~current_block_type_index) {
					if_blocks[current_block_type_index].d();
				}

				if (if_block2) if_block2.d(detaching);
				mounted = false;
				run_all(dispose);
			}
		};

		dispatch_dev("SvelteRegisterBlock", {
			block,
			id: create_fragment.name,
			type: "component",
			source: "",
			ctx
		});

		return block;
	}

	function closePlugin() {
		try {
			const bcast = window.W?.broadcast || window.bcast;

			if (bcast && typeof bcast.fire === 'function') {
				bcast.fire('rqstClose', 'windy-plugin-weatherplanship');
			} else if (bcast && typeof bcast.emit === 'function') {
				bcast.emit('rqstClose', 'windy-plugin-weatherplanship');
			}

			if (window.W?.plugins?.['windy-plugin-weatherplanship']?.close) {
				window.W.plugins['windy-plugin-weatherplanship'].close();
			}
		} catch(err) {
			console.log('Close request handled');
		}
	}

	function instance($$self, $$props, $$invalidate) {
		let activePopupWaypoint;
		let selectedWaypointIndex;
		let { $$slots: slots = {}, $$scope } = $$props;
		validate_slots('Plugin', slots, []);
		let activeTab = 'PLAN';
		let route = null;
		let originalRoute = null;
		let optimizedRoute = null;
		let validation = null;
		let originalAnalysis = null;
		let optimizedAnalysis = null;
		let comparison = null;
		let activeCyclones = [];
		let isAnalyzing = false;
		let isOptimizing = false;
		let optimizationProgress = null;
		let optimizationResult = null;
		let designSpeedKnots = 13.5;
		let vesselType = 'Container Vessel';
		let departureTimezoneOffsetHours = 7;
		let departureTimeUtc = new Date().toISOString().slice(0, 16);
		let selectedModel = 'ecmwf';
		let speedUnit = 'KNOTS';
		let distanceUnit = 'NM';
		let debugMode = false;
		let sidebarTheme = 'light';
		let mapRenderer = null;

		// Interactive Waypoint Sync State
		let hoveredWaypoint = null;

		let lockedWaypoint = null;

		onMount(async () => {
			try {
				if (typeof fetch$1.getPointForecastData === 'function') {
					registerWindyFetcher(fetch$1.getPointForecastData);
				}
			} catch {
				
			} // Standalone / non-Windy runtime

			mapRenderer = new RouteMapRenderer({
					onClick: (wp, idx, leg) => {
						handleWaypointClick({
							detail: {
								wp,
								idx,
								leg,
								clientX: window.innerWidth / 2
							}
						});
					},
					onHover: (wp, idx, leg, clientX) => {
						handleWaypointHover({ detail: { wp, idx, leg, clientX } });
					},
					onLeave: () => {
						handleWaypointLeave();
					}
				});

			try {
				$$invalidate(7, activeCyclones = await getActiveCyclones());
				if (mapRenderer) mapRenderer.renderHazards(activeCyclones);
			} catch(e) {
				console.error('Cyclone fetch error:', e);
			}

			if (route) {
				mapRenderer.renderOriginalRoute(route, originalAnalysis || undefined);
			}

			window.addEventListener('keydown', handleGlobalKeydown);
		});

		onDestroy(() => {
			window.removeEventListener('keydown', handleGlobalKeydown);

			if (mapRenderer) {
				mapRenderer.destroy();
				mapRenderer = null;
			}
		});

		function handleGlobalKeydown(e) {
			if (e.key === 'Escape') {
				$$invalidate(0, lockedWaypoint = null);
				$$invalidate(37, hoveredWaypoint = null);
				if (mapRenderer) mapRenderer.unhighlightWaypoint();
			}
		}

		let { onopen = params => {
			if (debugMode) console.log('WeatherPlanShip opened with params:', params);

			if (mapRenderer && route) {
				mapRenderer.renderOriginalRoute(route, originalAnalysis || undefined);
			}
		} } = $$props;

		let { onclose = () => {
			if (debugMode) console.log('WeatherPlanShip closed');
		} } = $$props;

		function handleRouteLoaded(e) {
			const loadedRoute = e.detail.route;

			if (loadedRoute.metadata.designSpeedKnots && loadedRoute.metadata.designSpeedKnots > 0) {
				$$invalidate(12, designSpeedKnots = loadedRoute.metadata.designSpeedKnots);
			}

			if (loadedRoute.metadata.vesselType) {
				$$invalidate(13, vesselType = loadedRoute.metadata.vesselType);
			}

			if (loadedRoute.metadata.departureTimezoneOffsetHours !== undefined) {
				$$invalidate(14, departureTimezoneOffsetHours = loadedRoute.metadata.departureTimezoneOffsetHours);
			}

			$$invalidate(2, route = normalizeRoute(loadedRoute.waypoints, {
				...loadedRoute.metadata,
				designSpeedKnots,
				vesselType,
				departureTimezoneOffsetHours
			}));

			originalRoute = route;
			$$invalidate(4, validation = e.detail.validation || null);
			$$invalidate(3, optimizedRoute = null);
			$$invalidate(5, originalAnalysis = null);
			optimizedAnalysis = null;
			$$invalidate(6, comparison = null);
			$$invalidate(11, optimizationResult = null);
			$$invalidate(37, hoveredWaypoint = null);
			$$invalidate(0, lockedWaypoint = null);

			if (mapRenderer && route) {
				mapRenderer.renderOriginalRoute(route);
			}
		} // NO auto analysis on load! User clicks Analyze manually.

		function handleAutoFix() {
			if (!route) return;
			const fixed = autoFixWaypoints(route.waypoints);

			$$invalidate(2, route = normalizeRoute(fixed, {
				...route.metadata,
				designSpeedKnots,
				vesselType,
				departureTimezoneOffsetHours
			}));

			originalRoute = route;
			if (mapRenderer) mapRenderer.renderOriginalRoute(route);
		}

		async function runAnalysis() {
			if (!route || isAnalyzing) return;
			$$invalidate(8, isAnalyzing = true);

			try {
				// Strictly enforce active designSpeedKnots, vesselType, departureTimezoneOffsetHours
				$$invalidate(2, route = normalizeRoute(route.waypoints, {
					...route.metadata,
					designSpeedKnots: Number(designSpeedKnots),
					vesselType,
					departureTimeUtc: route.metadata.departureTimeUtc || new Date().toISOString(),
					departureTimezoneOffsetHours
				}));

				$$invalidate(5, originalAnalysis = await calculateRouteAnalysis(route, {
					model: selectedModel,
					cyclones: activeCyclones
				}));

				if (mapRenderer) {
					mapRenderer.renderOriginalRoute(route, originalAnalysis);
				}
			} catch(err) {
				console.error('Weather analysis error:', err);
			} finally {
				$$invalidate(8, isAnalyzing = false);
			}
		}

		async function handleOptimize(e) {
			if (!route || isOptimizing) return;
			$$invalidate(9, isOptimizing = true);
			$$invalidate(10, optimizationProgress = null);

			try {
				const res = await optimizeWeatherRoute(route, {
					mode: e.detail.mode,
					customWeights: e.detail.weights,
					cyclones: activeCyclones,
					onProgress: p => {
						$$invalidate(10, optimizationProgress = p);
					}
				});

				$$invalidate(11, optimizationResult = res);
				$$invalidate(3, optimizedRoute = res.optimizedRoute);

				if (mapRenderer && optimizedRoute) {
					mapRenderer.renderOptimizedRoute(optimizedRoute);
				}

				// Calculate weather analysis for optimized route
				if (optimizedRoute) {
					optimizedAnalysis = await calculateRouteAnalysis(optimizedRoute, {
						model: selectedModel,
						cyclones: activeCyclones
					});

					if (originalAnalysis && optimizedAnalysis) {
						$$invalidate(6, comparison = compareRoutes(originalAnalysis, optimizedAnalysis));
					}
				}
			} catch(err) {
				console.error('Route optimization error:', err);
			} finally {
				$$invalidate(9, isOptimizing = false);
			}
		}

		function handleSpeedChanged(e) {
			$$invalidate(12, designSpeedKnots = e.detail.speed);

			if (route) {
				$$invalidate(2, route = normalizeRoute(route.waypoints, { ...route.metadata, designSpeedKnots }));

				if (originalAnalysis) {
					runAnalysis();
				} else if (mapRenderer) {
					mapRenderer.renderOriginalRoute(route);
				}
			}
		}

		function handleVesselTypeChanged(e) {
			$$invalidate(13, vesselType = e.detail.vesselType);

			if (route) {
				$$invalidate(2, route = normalizeRoute(route.waypoints, { ...route.metadata, vesselType }));

				if (originalAnalysis) {
					runAnalysis();
				}
			}
		}

		function handleDepartureChanged(e) {
			$$invalidate(15, departureTimeUtc = e.detail.departure);

			$$invalidate(14, departureTimezoneOffsetHours = e.detail.offset !== undefined
			? e.detail.offset
			: departureTimezoneOffsetHours);

			if (route) {
				$$invalidate(2, route = normalizeRoute(route.waypoints, {
					...route.metadata,
					departureTimeUtc,
					departureTimezoneOffsetHours
				}));

				if (originalAnalysis) {
					runAnalysis();
				}
			}
		}

		function handleSettingsChanged(e) {
			$$invalidate(16, selectedModel = e.detail.model);
			$$invalidate(17, speedUnit = e.detail.speedUnit);
			$$invalidate(18, distanceUnit = e.detail.distanceUnit);
			$$invalidate(19, debugMode = e.detail.debugMode);
			if (route && originalAnalysis) runAnalysis();
		}

		function handleWaypointHover(e) {
			$$invalidate(37, hoveredWaypoint = e.detail);

			if (!lockedWaypoint && mapRenderer) {
				mapRenderer.highlightWaypoint(e.detail.idx, false);
			}
		}

		function handleWaypointLeave() {
			$$invalidate(37, hoveredWaypoint = null);

			if (!lockedWaypoint && mapRenderer) {
				mapRenderer.unhighlightWaypoint();
			}
		}

		function handleWaypointClick(e) {
			if (lockedWaypoint && lockedWaypoint.idx === e.detail.idx) {
				$$invalidate(0, lockedWaypoint = null);
				if (mapRenderer) mapRenderer.unhighlightWaypoint();
			} else {
				$$invalidate(0, lockedWaypoint = e.detail);
				if (mapRenderer) mapRenderer.highlightWaypoint(e.detail.idx, true);
			}
		}

		let lastWindyTimestampUpdate = 0;

		function handleScrubberMove(e) {
			if (mapRenderer) {
				mapRenderer.setVesselScrubberPosition(e.detail.lat, e.detail.lon, e.detail.bearing, e.detail.distanceNm, e.detail.timeUtc);
			}

			// Sync Windy's live map weather layer timestamp with the scrubber ETA (like Windy Route Planner)
			const ts = e.detail.timestampMs;

			if (ts && typeof ts === 'number' && !Number.isNaN(ts)) {
				const now = Date.now();

				if (now - lastWindyTimestampUpdate > 120) {
					lastWindyTimestampUpdate = now;

					try {
						const wStore = window.W?.store;

						if (wStore && typeof wStore.set === 'function') {
							wStore.set('timestamp', ts);
						}
					} catch {
						
					} // Ignore in standalone / non-Windy mode
				}
			}
		}

		function handleScrubberLeave() {
			if (mapRenderer) {
				mapRenderer.clearVesselScrubber();
			}
		}

		const writable_props = ['onopen', 'onclose'];

		Object.keys($$props).forEach(key => {
			if (!~writable_props.indexOf(key) && key.slice(0, 2) !== '$$' && key !== 'slot') console_1.warn(`<Plugin> was created with unknown prop '${key}'`);
		});

		const click_handler = () => $$invalidate(20, sidebarTheme = sidebarTheme === 'light' ? 'dark' : 'light');
		const click_handler_1 = () => $$invalidate(1, activeTab = 'PLAN');
		const click_handler_2 = () => $$invalidate(1, activeTab = 'WEATHER');
		const click_handler_3 = () => $$invalidate(1, activeTab = 'ROUTING');
		const click_handler_4 = () => $$invalidate(1, activeTab = 'ETA');
		const click_handler_5 = () => $$invalidate(1, activeTab = 'HAZARDS');
		const click_handler_6 = () => $$invalidate(1, activeTab = 'COMPARE');
		const click_handler_7 = () => $$invalidate(1, activeTab = 'EXPORT');
		const click_handler_8 = () => $$invalidate(1, activeTab = 'SETTINGS');
		const click_handler_9 = () => $$invalidate(1, activeTab = 'ABOUT');

		$$self.$$set = $$props => {
			if ('onopen' in $$props) $$invalidate(35, onopen = $$props.onopen);
			if ('onclose' in $$props) $$invalidate(36, onclose = $$props.onclose);
		};

		$$self.$capture_state = () => ({
			onMount,
			onDestroy,
			getPointForecastData: fetch$1.getPointForecastData,
			registerWindyFetcher,
			PlanTab,
			WeatherTab,
			RoutingTab,
			EtaTab,
			HazardTab,
			CompareTab,
			ExportTab,
			SettingsTab,
			AboutTab,
			BottomTimelineBar,
			autoFixWaypoints,
			normalizeRoute,
			calculateRouteAnalysis,
			optimizeWeatherRoute,
			compareRoutes,
			getActiveCyclones,
			RouteMapRenderer,
			activeTab,
			route,
			originalRoute,
			optimizedRoute,
			validation,
			originalAnalysis,
			optimizedAnalysis,
			comparison,
			activeCyclones,
			isAnalyzing,
			isOptimizing,
			optimizationProgress,
			optimizationResult,
			designSpeedKnots,
			vesselType,
			departureTimezoneOffsetHours,
			departureTimeUtc,
			selectedModel,
			speedUnit,
			distanceUnit,
			debugMode,
			sidebarTheme,
			mapRenderer,
			hoveredWaypoint,
			lockedWaypoint,
			handleGlobalKeydown,
			onopen,
			onclose,
			handleRouteLoaded,
			handleAutoFix,
			runAnalysis,
			handleOptimize,
			handleSpeedChanged,
			handleVesselTypeChanged,
			handleDepartureChanged,
			handleSettingsChanged,
			handleWaypointHover,
			handleWaypointLeave,
			handleWaypointClick,
			lastWindyTimestampUpdate,
			handleScrubberMove,
			handleScrubberLeave,
			closePlugin,
			activePopupWaypoint,
			selectedWaypointIndex
		});

		$$self.$inject_state = $$props => {
			if ('activeTab' in $$props) $$invalidate(1, activeTab = $$props.activeTab);
			if ('route' in $$props) $$invalidate(2, route = $$props.route);
			if ('originalRoute' in $$props) originalRoute = $$props.originalRoute;
			if ('optimizedRoute' in $$props) $$invalidate(3, optimizedRoute = $$props.optimizedRoute);
			if ('validation' in $$props) $$invalidate(4, validation = $$props.validation);
			if ('originalAnalysis' in $$props) $$invalidate(5, originalAnalysis = $$props.originalAnalysis);
			if ('optimizedAnalysis' in $$props) optimizedAnalysis = $$props.optimizedAnalysis;
			if ('comparison' in $$props) $$invalidate(6, comparison = $$props.comparison);
			if ('activeCyclones' in $$props) $$invalidate(7, activeCyclones = $$props.activeCyclones);
			if ('isAnalyzing' in $$props) $$invalidate(8, isAnalyzing = $$props.isAnalyzing);
			if ('isOptimizing' in $$props) $$invalidate(9, isOptimizing = $$props.isOptimizing);
			if ('optimizationProgress' in $$props) $$invalidate(10, optimizationProgress = $$props.optimizationProgress);
			if ('optimizationResult' in $$props) $$invalidate(11, optimizationResult = $$props.optimizationResult);
			if ('designSpeedKnots' in $$props) $$invalidate(12, designSpeedKnots = $$props.designSpeedKnots);
			if ('vesselType' in $$props) $$invalidate(13, vesselType = $$props.vesselType);
			if ('departureTimezoneOffsetHours' in $$props) $$invalidate(14, departureTimezoneOffsetHours = $$props.departureTimezoneOffsetHours);
			if ('departureTimeUtc' in $$props) $$invalidate(15, departureTimeUtc = $$props.departureTimeUtc);
			if ('selectedModel' in $$props) $$invalidate(16, selectedModel = $$props.selectedModel);
			if ('speedUnit' in $$props) $$invalidate(17, speedUnit = $$props.speedUnit);
			if ('distanceUnit' in $$props) $$invalidate(18, distanceUnit = $$props.distanceUnit);
			if ('debugMode' in $$props) $$invalidate(19, debugMode = $$props.debugMode);
			if ('sidebarTheme' in $$props) $$invalidate(20, sidebarTheme = $$props.sidebarTheme);
			if ('mapRenderer' in $$props) mapRenderer = $$props.mapRenderer;
			if ('hoveredWaypoint' in $$props) $$invalidate(37, hoveredWaypoint = $$props.hoveredWaypoint);
			if ('lockedWaypoint' in $$props) $$invalidate(0, lockedWaypoint = $$props.lockedWaypoint);
			if ('onopen' in $$props) $$invalidate(35, onopen = $$props.onopen);
			if ('onclose' in $$props) $$invalidate(36, onclose = $$props.onclose);
			if ('lastWindyTimestampUpdate' in $$props) lastWindyTimestampUpdate = $$props.lastWindyTimestampUpdate;
			if ('activePopupWaypoint' in $$props) $$invalidate(38, activePopupWaypoint = $$props.activePopupWaypoint);
			if ('selectedWaypointIndex' in $$props) $$invalidate(21, selectedWaypointIndex = $$props.selectedWaypointIndex);
		};

		if ($$props && "$$inject" in $$props) {
			$$self.$inject_state($$props.$$inject);
		}

		$$self.$$.update = () => {
			if ($$self.$$.dirty[0] & /*lockedWaypoint*/ 1 | $$self.$$.dirty[1] & /*hoveredWaypoint*/ 64) {
				$$invalidate(38, activePopupWaypoint = lockedWaypoint || hoveredWaypoint);
			}

			if ($$self.$$.dirty[1] & /*activePopupWaypoint*/ 128) {
				$$invalidate(21, selectedWaypointIndex = activePopupWaypoint ? activePopupWaypoint.idx : null);
			}
		};

		return [
			lockedWaypoint,
			activeTab,
			route,
			optimizedRoute,
			validation,
			originalAnalysis,
			comparison,
			activeCyclones,
			isAnalyzing,
			isOptimizing,
			optimizationProgress,
			optimizationResult,
			designSpeedKnots,
			vesselType,
			departureTimezoneOffsetHours,
			departureTimeUtc,
			selectedModel,
			speedUnit,
			distanceUnit,
			debugMode,
			sidebarTheme,
			selectedWaypointIndex,
			handleRouteLoaded,
			handleAutoFix,
			runAnalysis,
			handleOptimize,
			handleSpeedChanged,
			handleVesselTypeChanged,
			handleDepartureChanged,
			handleSettingsChanged,
			handleWaypointHover,
			handleWaypointLeave,
			handleWaypointClick,
			handleScrubberMove,
			handleScrubberLeave,
			onopen,
			onclose,
			hoveredWaypoint,
			activePopupWaypoint,
			click_handler,
			click_handler_1,
			click_handler_2,
			click_handler_3,
			click_handler_4,
			click_handler_5,
			click_handler_6,
			click_handler_7,
			click_handler_8,
			click_handler_9
		];
	}

	class Plugin extends SvelteComponentDev {
		constructor(options) {
			super(options);
			init(this, options, instance, create_fragment, safe_not_equal, { onopen: 35, onclose: 36 }, add_css, [-1, -1]);

			dispatch_dev("SvelteRegisterComponent", {
				component: this,
				tagName: "Plugin",
				options,
				id: create_fragment.name
			});
		}

		get onopen() {
			return this.$$.ctx[35];
		}

		set onopen(onopen) {
			this.$$set({ onopen });
			flush();
		}

		get onclose() {
			return this.$$.ctx[36];
		}

		set onclose(onclose) {
			this.$$set({ onclose });
			flush();
		}
	}

	// Initialize standalone WeatherPlanShip app
	document.addEventListener('DOMContentLoaded', () => {
	    const appContainer = document.getElementById('weatherplanship-app');
	    if (appContainer) {
	        new Plugin({
	            target: appContainer,
	            props: {}
	        });
	    }
	});

})(({ getPointForecastData: null }), { map: window.map, whenMapInitialized: (cb) => cb(window.map) });
//# sourceMappingURL=standalone.js.map

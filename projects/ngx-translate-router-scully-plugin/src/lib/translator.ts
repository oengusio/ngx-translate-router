// The fesm2022 bundles of @ngx-translate/core use JIT-declare metadata: loading
// them in a bare Node context throws ("needs to be compiled using the JIT
// compiler") unless @angular/compiler is available. Import it first so the
// compiler is registered before the other requires run.
import '@angular/compiler';
import { createEnvironmentInjector, runInInjectionContext, inject } from '@angular/core';
import { ManualParserLoader, CacheMechanism } from '@oengus/ngx-translate-router';
import { TranslateService, provideTranslateService } from '@ngx-translate/core';
import { Location, LocationStrategy, LocationChangeListener } from '@angular/common';
import { join } from 'path';

// TranslateService has a no-arg constructor that resolves everything through
// inject(), so it must be created inside an injection context. A standalone
// environment injector built from provideTranslateService() gives us exactly
// that outside of a browser/SSR Angular app (this runs in the Scully CLI).
const translateInjector = createEnvironmentInjector(provideTranslateService(), null);
const translateService = runInInjectionContext(translateInjector, () => inject(TranslateService));

class MyLocationStrategy extends LocationStrategy {
  path(includeHash?: boolean): string {
    throw new Error('path not implemented.');
  }
  prepareExternalUrl(internal: string): string {
    throw new Error('prepareExternalUrl not implemented.');
  }
  getState(): unknown {
    throw new Error('getState not implemented.');
  }
  pushState(state: any, title: string, url: string, queryParams: string): void {
    throw new Error('pushState not implemented.');
  }
  replaceState(state: any, title: string, url: string, queryParams: string): void {
    throw new Error('replaceState not implemented.');
  }
  forward(): void {
    throw new Error('forward not implemented.');
  }
  back(): void {
    throw new Error('back not implemented.');
  }
  onPopState(fn: LocationChangeListener): void {
    // throw new Error('onPopState not implemented.');
  }
  getBaseHref(): string {
    // throw new Error('getBaseHref not implemented.');
    return '/';
  }

}

const parser = new ManualParserLoader(translateService, new Location(new MyLocationStrategy()), {
  alwaysSetPrefix: true,
  useCachedLang: false,
  defaultLangFunction: () => 'en',
  cacheName: 'none',
  cacheMechanism: CacheMechanism.Cookie,
  cookieFormat: '',
  initialNavigation: false
} as any);

export async function parseRoutes(routes: any[], config: any) {
  const newRoutes = [];
  const langKeys = Object.keys(config.langs);
  for (const langKey of langKeys) {
    const subRoutes = await translateRoutes(langKey, config.langs[langKey], routes, config.defaultLang);
    newRoutes.push(...subRoutes);
  }
  return newRoutes;
}

async function translateRoutes(lang, filePath, routeList, defaultLang) {
  // @ts-ignore
  return await import(join(process.cwd(), filePath)).then(translation => {
    // Feed the translations into the service store so the parser's
    // getParsedResult() lookups resolve against this language.
    translateService.setTranslation(lang, translation);
    // The store already holds `lang`, so use() resolves synchronously and
    // updates the service's current language.
    translateService.use(lang);
    // @ts-ignore
    parser._translationObject = translation;
    parser.currentLang = lang;
    parser.defaultLang = defaultLang;
    return routeList.reduce((result, element) => {
      if (element.type === 'default') {
        const translatedRoute = '/' + parser.currentLang + parser.translateRoute(element.route);
        result.push({...element, route: translatedRoute});
      } else if (element?.data?.lang === parser.currentLang) {
        const translatedRoute = '/' + parser.currentLang + parser.translateRoute(element.route);
        result.push({...element, route: translatedRoute});
      }
      return result;
    }, []);
  });

}
